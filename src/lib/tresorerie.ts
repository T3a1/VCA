import { anneeUniversitaire } from "./subventions.ts";

const MOIS = ["sept.", "oct.", "nov.", "déc.", "janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août"];

/** Dépenses de l'année universitaire (septembre → août) d'après leur date « AAAA-MM-JJ ». */
export const deLAnnee = <T extends { date_depense: string }>(lignes: T[], annee: number) =>
  lignes.filter((l) => anneeUniversitaire(l.date_depense) === annee);

/** Total des dépenses par mois, de septembre à août (12 entrées, centimes sommés sans arrondi flottant). */
export function parMois(lignes: { date_depense: string; montant: number | string }[]) {
  const centimes = new Array<number>(12).fill(0);
  for (const l of lignes) {
    const mois = Number(l.date_depense.slice(5, 7));
    centimes[(mois + 3) % 12] += Math.round(Number(l.montant) * 100);
  }
  return MOIS.map((mois, i) => ({ mois, total: centimes[i] / 100 }));
}

/** Années proposées : celle d'aujourd'hui, celles des dépenses et des budgets, de la plus récente à la plus ancienne. */
export function anneesDisponibles(dates: string[], aujourdhui: string) {
  return [...new Set([aujourdhui, ...dates].map(anneeUniversitaire))].sort((a, b) => b - a);
}

/** Part de chaque libellé dans le total, en pourcentage entier, du plus gros au plus petit. */
export function repartition(parts: { titre: string; total: number }[]) {
  const somme = parts.reduce((s, p) => s + p.total, 0);
  return parts
    .filter((p) => p.total > 0)
    .map((p) => ({ ...p, pct: somme ? Math.round((p.total / somme) * 100) : 0 }))
    .sort((a, b) => b.total - a.total);
}
