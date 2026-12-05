/** Retire les caractères réservés par les filtres PostgREST et limite la longueur. */
export function nettoyer(saisie: string): string {
  return saisie.replace(/[,()"\\%*_]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

const simplifier = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Comparaison sans accents ni majuscules. */
export const contient = (texte: string, q: string) => simplifier(texte).includes(simplifier(q));

/** Court passage autour du premier endroit où le mot apparaît. */
export function extrait(texte: string, q: string, marge = 70): string {
  const plat = texte.replace(/\s+/g, " ").trim();
  const i = Math.max(0, plat.toLowerCase().indexOf(q.toLowerCase()));
  const debut = Math.max(0, i - marge);
  const fin = Math.min(plat.length, i + q.length + marge);
  return `${debut > 0 ? "…" : ""}${plat.slice(debut, fin)}${fin < plat.length ? "…" : ""}`;
}
