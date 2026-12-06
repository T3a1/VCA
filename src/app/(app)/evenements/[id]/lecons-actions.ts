"use server";

import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { synthetiserLecons } from "@/lib/ai/lecons";
import { requireMember } from "@/lib/auth";
import { formaterPeriode } from "../dates";
import { gereEvenement, lireEvenement } from "../donnees";
import { chargerEditions } from "../lecons";

export type EtatLecons = { texte?: string; erreur?: string };

/** Synthèse à la demande : les éditions sont retrouvées côté serveur (jamais fournies par le navigateur), rien n'est stocké. */
export async function genererLecons(id: string): Promise<EtatLecons> {
  await requireMember();
  const e = await lireEvenement(id);
  if (!e || !(await gereEvenement(e))) return { erreur: "Tu n'as pas le droit de consulter les leçons de cet événement." };
  if (!process.env.GEMINI_API_KEY) return { erreur: "Génération indisponible : la clé GEMINI_API_KEY n'est pas configurée." };

  try {
    const avecBilan = (await chargerEditions(e)).filter((p) => p.bilan);
    if (avecBilan.length === 0) return { erreur: "Aucune édition précédente n'a de bilan enregistré : rien à synthétiser." };
    const texte = await synthetiserLecons(
      e.titre,
      avecBilan.map((p, i) => ({
        ref: `E${i + 1}`,
        titre: p.titre,
        quand: formaterPeriode(p.debut, p.debut),
        lieu: p.lieu,
        bilan: p.bilan!,
      })),
    );
    return { texte };
  } catch (erreur) {
    if (erreur instanceof QuotaError) return { erreur: MESSAGE_QUOTA };
    console.error(erreur);
    return { erreur: "La synthèse a échoué, réessaie." };
  }
}
