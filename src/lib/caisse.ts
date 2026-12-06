/** Billets et pièces de l'euro, en centimes, du plus grand au plus petit. */
export const VALEURS = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1] as const;

export const libelleValeur = (c: number) =>
  c >= 500 ? `Billet de ${c / 100} €` : c >= 100 ? `Pièce de ${c / 100} €` : `Pièce de ${c} c`;

/** Garde les valeurs connues avec une quantité entière de 1 à 9999 ; le reste est ignoré. */
export function nettoyerDetail(brut: Record<string, unknown>): Record<string, number> {
  const detail: Record<string, number> = {};
  for (const v of VALEURS) {
    const n = Number(brut[String(v)]);
    if (Number.isInteger(n) && n > 0 && n <= 9999) detail[String(v)] = n;
  }
  return detail;
}

/** Total en euros (calcul en centimes entiers). */
export const totalDetail = (detail: Record<string, number>) =>
  Object.entries(detail).reduce((s, [valeur, n]) => s + Number(valeur) * n, 0) / 100;

/** Écart avec le comptage précédent, en euros ; null s'il n'y en a pas. */
export const ecartAvec = (total: number, precedent: number | null) =>
  precedent === null ? null : Math.round((total - precedent) * 100) / 100;
