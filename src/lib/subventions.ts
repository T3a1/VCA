export const STATUTS = ["brouillon", "prete", "envoyee", "acceptee", "refusee", "cloturee"] as const;
export type StatutSubvention = (typeof STATUTS)[number];

export const LIBELLES: Record<StatutSubvention, string> = {
  brouillon: "Brouillon",
  prete: "Prête à envoyer",
  envoyee: "Envoyée",
  acceptee: "Acceptée",
  refusee: "Refusée",
  cloturee: "Clôturée",
};

/** Année universitaire (septembre → août) d'une date ISO « AAAA-MM-JJ » : renvoie l'année de rentrée. */
export function anneeUniversitaire(date: string): number {
  const [a, m] = date.split("-").map(Number);
  return m >= 9 ? a : a - 1;
}

export const libelleAnnee = (a: number) => `${a}-${a + 1}`;

export type LigneSubvention = {
  id: string;
  titre: string;
  statut: StatutSubvention;
  date_envoi: string | null;
  echeance_compte_rendu: string | null;
};

/** Ce qu'il reste à faire : envois, réponses attendues, comptes rendus (en retard si l'échéance est passée). */
export function aFaire(lignes: LigneSubvention[], aujourdhui: string) {
  const taches: { id: string; texte: string; retard: boolean }[] = [];
  for (const l of lignes) {
    if (l.statut === "prete") taches.push({ id: l.id, texte: `Envoyer « ${l.titre} »`, retard: false });
    if (l.statut === "envoyee") taches.push({ id: l.id, texte: `Réponse attendue pour « ${l.titre} »`, retard: false });
    if (l.statut === "acceptee" && l.echeance_compte_rendu)
      taches.push({
        id: l.id,
        texte: `Compte rendu de « ${l.titre} » avant le ${l.echeance_compte_rendu.split("-").reverse().join("/")}`,
        retard: l.echeance_compte_rendu < aujourdhui,
      });
  }
  return taches.sort((a, b) => Number(b.retard) - Number(a.retard));
}

/** Part des demandes répondues qui ont été acceptées (ou clôturées après acceptation) ; null sans réponse. */
export function tauxObtention(lignes: { statut: StatutSubvention; montant_accorde: number | null }[]): number | null {
  const reponses = lignes.filter((l) => l.statut === "acceptee" || l.statut === "refusee" || l.statut === "cloturee");
  if (reponses.length === 0) return null;
  const obtenues = reponses.filter((l) => l.statut !== "refusee" && (l.montant_accorde ?? 0) > 0).length;
  return Math.round((obtenues / reponses.length) * 100);
}
