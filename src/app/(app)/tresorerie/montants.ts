/** « 1 250,50 » -> 1250.5 ; null si ce n'est pas un montant positif à deux décimales au plus. */
export function lireMontant(saisie: string): number | null {
  const texte = saisie.replace(/[\s€]/g, "").replace(",", ".");
  return /^\d{1,9}(\.\d{1,2})?$/.test(texte) ? Number(texte) : null;
}

/** Somme faite en centimes pour éviter les écarts d'arrondi. */
export const somme = (montants: (number | string)[]) =>
  montants.reduce<number>((total, m) => total + Math.round(Number(m) * 100), 0) / 100;

export const euros = (montant: number | string) =>
  Number(montant).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
