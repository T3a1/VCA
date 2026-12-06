/** Catégories que chaque membre peut masquer, avec les types de notification qu'elles couvrent. */
export const CATEGORIES = [
  { id: "echeances", libelle: "Échéances administratives", types: ["Échéance"] },
  { id: "contrats", libelle: "Contrats à renouveler", types: ["Contrat"] },
  { id: "evenements", libelle: "Événements à venir", types: ["Événement"] },
  { id: "conflits", libelle: "Conflits de calendrier", types: ["Conflit"] },
  { id: "sondages", libelle: "Sondages sans réponse", types: ["Sondage"] },
  { id: "passation", libelle: "Passation et fins de mandat", types: ["Passation", "Accès", "Fiche de poste", "Fin de mandat"] },
] as const;

export type CategorieId = (typeof CATEGORIES)[number]["id"];

export const estCategorie = (v: string): v is CategorieId => CATEGORIES.some((c) => c.id === v);

/** Retire les notifications des catégories masquées ; un type inconnu reste affiché. */
export function filtrerParPreferences<T extends { type: string }>(liste: T[], masquees: readonly string[]): T[] {
  const cache = new Set(CATEGORIES.filter((c) => masquees.includes(c.id)).flatMap((c) => c.types as readonly string[]));
  return liste.filter((n) => !cache.has(n.type));
}
