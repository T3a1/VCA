// Vue agrégée d'un espace : une ligne comparative par asso. Calcul pur, sans accès base.
import { calculerLignes, type SuiviObligation } from "@/app/(app)/calendrier/obligations/calcul";
import type { TypeAsso } from "@/app/(app)/calendrier/obligations/referentiel";
import { calculerPreparation } from "@/lib/passation/preparation";

export type EntreesAsso = {
  id: string;
  nom: string;
  slug: string;
  type: string;
  membres: number;
  suivi: SuiviObligation[];
  evenementsAVenir: number;
  /** Dates ISO de dépôt des documents. */
  depots: string[];
  postes: { cle: string; label: string }[];
  postesAvecDossier: string[];
  titresWiki: string[];
  taches: { responsable: boolean; fait: boolean }[];
};

export type LigneFederation = {
  id: string;
  nom: string;
  slug: string;
  type: string;
  membres: number;
  retards: number;
  evenements: number;
  preparation: number;
  /** Date ISO du dernier dépôt, ou null. */
  dernierDepot: string | null;
};

export type ColonneFederation = "nom" | "membres" | "retards" | "evenements" | "preparation" | "dernierDepot";
export const COLONNES: { cle: ColonneFederation; label: string; numerique: boolean }[] = [
  { cle: "nom", label: "Asso", numerique: false },
  { cle: "membres", label: "Membres", numerique: true },
  { cle: "retards", label: "Obligations en retard", numerique: true },
  { cle: "evenements", label: "Événements à venir", numerique: true },
  { cle: "preparation", label: "Préparation passation", numerique: true },
  { cle: "dernierDepot", label: "Dernier dépôt", numerique: true },
];

export const colonneValide = (v: string | undefined): ColonneFederation =>
  COLONNES.find((c) => c.cle === v)?.cle ?? "nom";

export function calculerLigne(a: EntreesAsso, aujourdhui: string): LigneFederation {
  const retards = calculerLignes(a.id, a.type as TypeAsso, a.suivi, aujourdhui).filter((o) => !o.fait && o.reste < 0).length;
  const ilYaUnAn = new Date(Date.parse(aujourdhui) - 365 * 864e5).toISOString();
  const prep = calculerPreparation({
    postes: a.postes,
    postesAvecDossier: a.postesAvecDossier,
    titresWiki: a.titresWiki,
    documentsRecents: a.depots.filter((d) => d >= ilYaUnAn).length,
    obligations: a.suivi.map((s) => ({ echeance: s.echeance, fait: s.fait })),
    taches: a.taches,
    aujourdhui,
  });
  return {
    id: a.id,
    nom: a.nom,
    slug: a.slug,
    type: a.type,
    membres: a.membres,
    retards,
    evenements: a.evenementsAVenir,
    preparation: prep.score,
    dernierDepot: a.depots.reduce<string | null>((m, d) => (!m || d > m ? d : m), null),
  };
}

/** Tri stable ; les valeurs absentes (dernier dépôt) passent toujours en dernier. */
export function trier(lignes: LigneFederation[], col: ColonneFederation, desc: boolean): LigneFederation[] {
  const sens = desc ? -1 : 1;
  return [...lignes].sort((x, y) => {
    const a = x[col];
    const b = y[col];
    if (a === null && b === null) return x.nom.localeCompare(y.nom, "fr");
    if (a === null) return 1;
    if (b === null) return -1;
    const c = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "fr");
    return c * sens || x.nom.localeCompare(y.nom, "fr");
  });
}
