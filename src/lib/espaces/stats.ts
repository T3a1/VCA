/** Statistiques d'usage d'un espace : uniquement des totaux, jamais de nom ni de contenu. Calcul pur. */
export type StatsEspace = {
  assos: number;
  membres: number;
  documents: number;
  documents30: number;
  questions: number;
  questions30: number;
  evenements: number;
  inscriptions: number;
  taches: number;
  tachesFaites: number;
  reunions: number;
};

const n = (v: number) => v.toLocaleString("fr-FR");

/** Chiffres clés prêts pour le pitch : libellé + valeur, sans valeur nulle trompeuse. */
export function chiffresCles(s: StatsEspace): { libelle: string; valeur: string; detail?: string }[] {
  const lignes = [
    { libelle: "associations", valeur: n(s.assos) },
    { libelle: "membres", valeur: n(s.membres) },
    { libelle: "documents conservés", valeur: n(s.documents), detail: s.documents30 ? `+${n(s.documents30)} ces 30 jours` : undefined },
    { libelle: "questions posées à l'assistant", valeur: n(s.questions), detail: s.questions30 ? `+${n(s.questions30)} ces 30 jours` : undefined },
    { libelle: "événements organisés", valeur: n(s.evenements) },
    { libelle: "inscriptions recueillies", valeur: n(s.inscriptions) },
    { libelle: "réunions préparées", valeur: n(s.reunions) },
    {
      libelle: "tâches terminées",
      valeur: n(s.tachesFaites),
      detail: s.taches ? `${Math.round((s.tachesFaites / s.taches) * 100)} % des ${n(s.taches)} tâches` : undefined,
    },
  ];
  return lignes.filter((l) => l.valeur !== "0");
}

/** Phrase unique à coller dans le pitch. */
export function phrasePitch(s: StatsEspace): string {
  const parts = [`${n(s.assos)} association${s.assos > 1 ? "s" : ""}`, `${n(s.membres)} membre${s.membres > 1 ? "s" : ""}`];
  if (s.documents) parts.push(`${n(s.documents)} documents sauvegardés`);
  if (s.questions) parts.push(`${n(s.questions)} questions posées à l'assistant`);
  if (s.evenements) parts.push(`${n(s.evenements)} événements`);
  return `AssoHUB, c'est déjà ${parts.join(", ")}.`;
}
