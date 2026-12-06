import { echeance, obligationsPour, type TypeAsso } from "@/app/(app)/calendrier/obligations/referentiel";

export const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

export type EvtAnnee = { id: string; titre: string; debut: string; lieu?: string | null; asso?: string | null };
export type ObligAnnee = { titre: string; date: string };
export type MoisAnnee = {
  mois: number; // 1-12
  obligations: ObligAnnee[];
  evenements: EvtAnnee[];
  precedents: EvtAnnee[]; // même mois, année précédente
};

const jour = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

/** Année demandée (`?annee=`), bornée ; à défaut l'année courante. */
export function anneeValide(brut: string | undefined, courante: number) {
  const n = Number(brut);
  return Number.isInteger(n) && n >= 2000 && n <= 2100 ? n : courante;
}

/** Date d'échéance (fin de mois) d'une obligation pour le mois civil `mois` de l'année `annee`. */
export const dateObligation = (mois: number, annee: number) =>
  echeance(mois, `${mois >= 9 ? annee : annee - 1}-10-01`);

/** Regroupe obligations, événements de l'année et rappels de l'an dernier par mois. Fonction pure. */
export function construireAnnee(annee: number, types: TypeAsso[], evenements: EvtAnnee[]): MoisAnnee[] {
  const obligations = new Map<string, number>();
  for (const t of types) for (const o of obligationsPour(t)) obligations.set(o.titre, o.mois);
  return MOIS.map((_, i) => {
    const mois = i + 1;
    const pref = (a: number) => `${a}-${String(mois).padStart(2, "0")}`;
    const dans = (a: number) =>
      evenements.filter((e) => jour(e.debut).startsWith(pref(a))).sort((x, y) => x.debut.localeCompare(y.debut));
    return {
      mois,
      obligations: [...obligations]
        .filter(([, m]) => m === mois)
        .map(([titre]) => ({ titre, date: dateObligation(mois, annee) })),
      evenements: dans(annee),
      precedents: dans(annee - 1),
    };
  });
}
