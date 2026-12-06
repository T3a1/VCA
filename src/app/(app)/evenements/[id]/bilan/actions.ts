"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { ErreurIngestion, ingestFile } from "@/lib/cloud/ingest";
import { createClient } from "@/lib/supabase/server";
import { formaterPeriode } from "../../dates";
import { gereEvenement, lireEvenement } from "../../donnees";
import { CHAMPS, nomDuBilan, redigerBilan, type Saisie } from "./document";

export async function enregistrerBilan(id: string, saisie: Saisie): Promise<{ erreur: string }> {
  const { userId } = await requireMember();
  const e = await lireEvenement(id);
  // ingestFile écrit avec la service role : le droit se vérifie ici.
  if (!e || !(await gereEvenement(e))) return { erreur: "Tu n'as pas le droit d'enregistrer ce bilan." };
  if (Date.parse(e.debut) > Date.now()) return { erreur: "Le bilan s'écrit une fois l'événement commencé." };

  const propre = Object.fromEntries(CHAMPS.map(([cle]) => [cle, String(saisie[cle] ?? "").slice(0, 4000)])) as Saisie;
  if (Object.values(propre).every((v) => !v.trim())) return { erreur: "Remplissez au moins un champ." };

  const supabase = await createClient();
  let { data: dossier } = await supabase
    .from("dossiers")
    .select("id")
    .eq("asso_id", e.asso_id)
    .eq("poste", "respo_event")
    .limit(1)
    .maybeSingle();
  if (!dossier) {
    const cree = await supabase
      .from("dossiers")
      .insert({ asso_id: e.asso_id, nom: "Événements", poste: "respo_event", roles_lecture: ["bureau", "ancien"] })
      .select("id")
      .single();
    if (cree.error) return { erreur: "Impossible de préparer le dossier Événements." };
    dossier = cree.data;
  }

  const texte = redigerBilan(
    { titre: e.titre, lieu: e.lieu, asso: e.assos?.nom ?? "", quand: formaterPeriode(e.debut, e.fin) },
    propre,
  );
  try {
    await ingestFile(e.asso_id, new File([texte], nomDuBilan(e.titre, e.debut), { type: "text/markdown" }), {
      dossierId: dossier.id,
      userId,
      // Un bilan régénéré à l'identique reste autorisé.
      refuserDoublon: false,
    });
  } catch (cause) {
    console.error(cause);
    return {
      erreur:
        cause instanceof ErreurIngestion && cause.etape === "indexation"
          ? "L'indexation est saturée : patiente une minute puis réessaie."
          : "L'enregistrement a échoué, réessaie.",
    };
  }
  revalidatePath(`/evenements/${id}/bilan`);
  redirect(`/evenements/${id}/bilan`);
}
