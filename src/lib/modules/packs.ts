type TypesAsso = "etudiante" | "sportive" | "quartier" | "culturelle" | "caritative";
import { MODULES } from "./index.ts";

/** Modules installés à la création d'une asso, selon son type. Le socle est toujours là ; le reste s'ajoute depuis le store. */
export const PACKS: Record<TypesAsso, string[]> = {
  etudiante: ["evenements", "calendrier", "tresorerie", "adhesions", "taches", "reunions", "passation", "wiki"],
  sportive: ["evenements", "calendrier", "adhesions", "tresorerie", "materiel", "taches", "passation"],
  quartier: ["evenements", "calendrier", "adhesions", "partenaires", "reunions", "taches", "passation"],
  culturelle: ["evenements", "calendrier", "adhesions", "tresorerie", "materiel", "partenaires", "passation"],
  caritative: ["evenements", "tresorerie", "adhesions", "partenaires", "impact", "contrats", "passation", "wiki"],
};

/** Pack d'un type, complété des modules qu'ils requièrent, sans doublon ni identifiant inconnu. */
export function packPour(type: string): string[] {
  const base = Object.hasOwn(PACKS, type) ? PACKS[type as keyof typeof PACKS] : [];
  const ids = new Set<string>();
  for (const id of base) {
    const m = MODULES.find((x) => x.id === id && x.categorie !== "socle");
    if (!m) continue;
    ids.add(m.id);
    for (const r of m.requiert ?? []) ids.add(r);
  }
  return [...ids];
}
