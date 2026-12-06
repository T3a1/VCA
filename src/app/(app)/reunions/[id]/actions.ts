"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { correspond } from "@/lib/assistant/mentions";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { peutEcrire } from "../donnees";
import { lireCompteRendu, redigerCompteRendu } from "../redaction";

export type EtatCompteRendu = { erreur?: string; notes?: string };

export async function genererCompteRendu(reunionId: string, _etat: EtatCompteRendu, f: FormData): Promise<EtatCompteRendu> {
  await requireMember();
  const notes = String(f.get("notes") ?? "").trim().slice(0, 12000);
  const echec = (erreur: string) => ({ erreur, notes });
  const supabase = await createClient();
  const { data: reunion } = await supabase.from("reunions").select("asso_id, titre, debut").eq("id", reunionId).maybeSingle();
  if (!reunion || !(await peutEcrire(reunion.asso_id))) return echec("Tu n'as pas le droit de modifier cette réunion.");
  if (!notes) return echec("Saisis des notes.");

  // Les notes sont gardées même si l'IA échoue ensuite.
  const { error } = await supabase.from("reunions").update({ notes }).eq("id", reunionId);
  if (error) return echec("L'enregistrement des notes a échoué, réessaie.");
  if (!process.env.GEMINI_API_KEY) return echec("Notes enregistrées. Génération indisponible : la clé GEMINI_API_KEY n'est pas configurée.");

  const { data: points } = await supabase.from("reunion_points").select("titre").eq("reunion_id", reunionId).order("created_at");
  const fiche = [
    `Réunion : ${reunion.titre}`,
    `Date : ${formaterPeriode(reunion.debut, reunion.debut)}`,
    points?.length ? `Ordre du jour :\n${points.map((p) => `- ${p.titre}`).join("\n")}` : null,
    `Notes :\n${notes}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const compte = await redigerCompteRendu(fiche);
    const { error } = await supabase.from("reunions").update({ compte_rendu: compte }).eq("id", reunionId);
    if (error) throw new Error(`reunions: ${error.message}`);
  } catch (erreur) {
    console.error(erreur);
    return echec(erreur instanceof QuotaError ? MESSAGE_QUOTA : "Notes enregistrées, mais la rédaction a échoué, réessaie.");
  }
  revalidatePath(`/reunions/${reunionId}`);
  return { notes };
}

/** Crée une tâche par action du compte rendu (responsable retrouvé par son nom, doublons ignorés), en un clic. */
export async function creerTachesDuCompteRendu(reunionId: string) {
  await requireMember();
  const supabase = await createClient();
  const { data: reunion } = await supabase.from("reunions").select("asso_id, compte_rendu").eq("id", reunionId).maybeSingle();
  const compte = lireCompteRendu(reunion?.compte_rendu);
  if (!reunion || !compte || !(await peutEcrire(reunion.asso_id))) redirect(`/reunions/${reunionId}?erreur=1`);
  const [{ data: membres }, { data: existantes }] = await Promise.all([
    supabase.from("membres").select("user_id, profiles(nom)").eq("asso_id", reunion.asso_id),
    supabase.from("taches").select("titre").eq("asso_id", reunion.asso_id),
  ]);
  const connus = new Set((existantes ?? []).map((t) => String(t.titre).trim().toLowerCase()));
  const nom = (m: { profiles: unknown }) => ([m.profiles].flat()[0] as { nom?: string } | null)?.nom ?? "";
  const lignes = compte.actions
    .map((a) => ({
      asso_id: reunion.asso_id,
      titre: a.action.slice(0, 200),
      echeance: a.echeance,
      responsable_id: a.responsable ? ((membres ?? []).find((m) => nom(m) && correspond(nom(m), a.responsable!))?.user_id ?? null) : null,
    }))
    .filter((l) => !connus.has(l.titre.toLowerCase()));
  if (lignes.length) {
    const { error } = await supabase.from("taches").insert(lignes);
    if (error) redirect(`/reunions/${reunionId}?erreur=1`);
    revalidatePath("/taches");
  }
  redirect(`/reunions/${reunionId}?taches=${lignes.length}`);
}
