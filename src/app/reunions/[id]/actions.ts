"use server";

import { revalidatePath } from "next/cache";
import { formaterPeriode } from "@/app/evenements/dates";
import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { peutEcrire } from "../donnees";
import { redigerCompteRendu } from "../redaction";

export type EtatCompteRendu = { erreur?: string; notes?: string };

export async function genererCompteRendu(reunionId: string, _etat: EtatCompteRendu, f: FormData): Promise<EtatCompteRendu> {
  await requireMember();
  const notes = String(f.get("notes") ?? "").trim().slice(0, 12000);
  const echec = (erreur: string) => ({ erreur, notes });
  const supabase = await createClient();
  const { data: reunion } = await supabase.from("reunions").select("asso_id, titre, debut").eq("id", reunionId).maybeSingle();
  if (!reunion || !(await peutEcrire(reunion.asso_id))) return echec("Vous n'avez pas le droit de modifier cette réunion.");
  if (!notes) return echec("Saisissez des notes.");

  // Les notes sont gardées même si l'IA échoue ensuite.
  const { error } = await supabase.from("reunions").update({ notes }).eq("id", reunionId);
  if (error) return echec("L'enregistrement des notes a échoué, réessayez.");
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
    return echec(erreur instanceof QuotaError ? MESSAGE_QUOTA : "Notes enregistrées, mais la rédaction a échoué, réessayez.");
  }
  revalidatePath(`/reunions/${reunionId}`);
  return { notes };
}
