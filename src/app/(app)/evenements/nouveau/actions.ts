"use server";

import { extraireEvenementTexte, MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { membreActif, assosGerables } from "../donnees";

export type EtatBrouillon = { erreur?: string; valeurs?: Record<string, string> };

/** Pré-remplit le formulaire depuis un texte libre. N'enregistre rien. */
export async function brouillonDepuisTexte(texte: string): Promise<EtatBrouillon> {
  const saisie = texte.trim();
  if (saisie.length < 5) return { erreur: "Décris ton événement en une phrase ou deux." };
  try {
    const membre = await membreActif();
    if ((await assosGerables(membre)).length === 0) return { erreur: "Tu n'as pas le droit de créer un événement." };
    const e = await extraireEvenementTexte(saisie);
    if (!e) return { erreur: "Je n'ai pas réussi à comprendre le texte, précise le titre et la date." };
    const description = [e.description, e.capacite ? `Capacité : ${e.capacite} personnes.` : ""].filter(Boolean).join("\n\n");
    return { valeurs: { titre: e.titre, debut: e.debut, fin: e.fin, lieu: e.lieu, description } };
  } catch (erreur) {
    if (erreur instanceof QuotaError) return { erreur: MESSAGE_QUOTA };
    console.error(erreur);
    return { erreur: "L'analyse a échoué, réessaie ou remplis le formulaire à la main." };
  }
}
