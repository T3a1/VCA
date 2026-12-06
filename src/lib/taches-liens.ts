/** Rapprochement de noms de membres et de titres de tâches : calcul pur, partagé par le compte rendu et l'assistant. */

const sansAccent = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const MOTS_VIDES = new Set(["le", "la", "les", "un", "une", "des", "de", "du", "d", "l", "a", "au", "aux", "et", "ou", "pour", "sur", "en", "par", "avec", "que", "qui", "ce", "cette", "il", "faut", "faire"]);

/** Mots significatifs d'un titre : sans accent, sans mots vides, accords de base retirés (s final). */
export function mots(titre: string): string[] {
  return sansAccent(titre)
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length > 1 && !MOTS_VIDES.has(m))
    .map((m) => (m.length > 3 ? m.replace(/(s|x)$/, "") : m));
}

/** Deux titres désignent-ils la même tâche ? Identiques, ou au moins 70 % de mots communs (le plus court est inclus dans l'autre). */
export function similaire(a: string, b: string): boolean {
  const x = new Set(mots(a));
  const y = new Set(mots(b));
  if (x.size === 0 || y.size === 0) return sansAccent(a).trim() === sansAccent(b).trim();
  const communs = [...x].filter((m) => y.has(m)).length;
  return communs / Math.min(x.size, y.size) >= 0.7 && communs / Math.max(x.size, y.size) >= 0.5;
}

/** Première tâche existante qui ressemble au titre, ou null. */
export const doublonDe = (titre: string, existants: string[]): string | null => existants.find((e) => similaire(titre, e)) ?? null;

export type MembreNom = { id: string; nom: string };

/**
 * Membres qui correspondent à un nom cité (« Hugo », « hugo martin »). Un nom complet identique l'emporte ;
 * sinon tous ceux dont le nom contient chaque mot cité. Plus d'un résultat = ambigu : l'humain choisit.
 */
export function candidats(cite: string, membres: MembreNom[]): MembreNom[] {
  const voulu = sansAccent(cite).trim();
  if (!voulu) return [];
  const exacts = membres.filter((m) => sansAccent(m.nom).trim() === voulu);
  if (exacts.length > 0) return exacts;
  const termes = voulu.split(/\s+/);
  return membres.filter((m) => termes.every((t) => sansAccent(m.nom).includes(t)));
}
