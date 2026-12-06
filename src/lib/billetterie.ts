/** Tarifs de billetterie : calculs purs (recettes estimées, places restantes), partagés par la gestion et la page publique. */
export type Tarif = { id: string; nom: string; prix: number; places: number | null };

export const euros = (n: number) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;

/** Inscrits par tarif, recette estimée (prix × inscrits) et inscrits sans tarif (inscrits avant la création des tarifs). */
export function recettes(tarifs: Tarif[], inscrits: { tarif_id: string | null }[]) {
  const lignes = tarifs.map((t) => {
    const n = inscrits.filter((i) => i.tarif_id === t.id).length;
    return { ...t, inscrits: n, recette: Math.round(n * t.prix * 100) / 100, restantes: t.places === null ? null : Math.max(0, t.places - n) };
  });
  const sansTarif = inscrits.filter((i) => !i.tarif_id || !tarifs.some((t) => t.id === i.tarif_id)).length;
  return { lignes, sansTarif, total: Math.round(lignes.reduce((s, l) => s + l.recette, 0) * 100) / 100 };
}

/** Lit un prix saisi (« 5 », « 7,50 ») ; null si invalide. */
export function lirePrix(saisie: string): number | null {
  const t = saisie.trim().replace(",", ".").replace(/\s*€$/, "");
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}
