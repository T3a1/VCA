export type Assemblee = {
  id: string;
  tenue_le: string;
  lieu: string;
  ordre_du_jour: string;
  inscrits: number;
  quorum_pct: number;
  presents: number | null;
  decisions: string | null;
  faits: string[];
};

export const CHECKLIST = ["Convocation envoyée (délai des statuts)", "Rapport moral rédigé", "Rapport financier rédigé", "Appel à candidatures", "Feuille d’émargement imprimée", "PV signé et archivé"];

export const quorum = (a: Assemblee) => Math.ceil((a.inscrits * a.quorum_pct) / 100);

const long = (j: string) => new Date(j).toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "UTC" });

export const convocation = (asso: string, a: Assemblee) =>
  `Objet : convocation à l’assemblée générale de ${asso}\n\nBonjour,\n\nL’assemblée générale se tiendra le ${long(a.tenue_le)} (${a.lieu}).\n\nOrdre du jour :\n${a.ordre_du_jour}\n\nQuorum : ${quorum(a)} présents sur ${a.inscrits} membres. En cas d’empêchement, consultez les statuts pour les procurations.\n\nLe bureau`;

export const proces = (asso: string, a: Assemblee) =>
  `PROCÈS-VERBAL de l’assemblée générale de ${asso}\n\nDate : ${long(a.tenue_le)}\nLieu : ${a.lieu}\nPrésents : ${a.presents ?? "…"} sur ${a.inscrits} (quorum : ${quorum(a)}, ${a.presents === null ? "à constater" : a.presents >= quorum(a) ? "atteint" : "NON atteint"})\n\nOrdre du jour :\n${a.ordre_du_jour}\n\nDécisions :\n${a.decisions ?? "…"}\n\nSignatures : Présidence et secrétariat`;
