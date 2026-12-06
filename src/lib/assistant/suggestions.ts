export type ContexteAsso = {
  role: "admin_espace" | "bureau" | "ancien" | "membre";
  /** Poste au bureau (president, tresorier, secretaire, respo_event…), s'il y en a un. */
  poste?: string | null;
  /** Titres des obligations non faites et dépassées. */
  obligationsEnRetard: string[];
  /** Postes ayant déjà eu au moins un mandat terminé. */
  postesAnciens: string[];
  /** Titre du dernier événement passé, s'il existe. */
  dernierEvenement: string | null;
  /** Il existe au moins un événement à venir. */
  evenementAVenir: boolean;
};

/** Questions propres à chaque poste : ce que cette personne a besoin de retrouver en priorité. */
export const PAR_POSTE: Record<string, string[]> = {
  president: [
    "Quelles décisions sont à prendre cette semaine ?",
    "Résume l'état de l'asso pour la prochaine réunion de bureau.",
    "Quelles échéances administratives approchent ?",
  ],
  tresorier: [
    "Quelles dépenses n'ont pas encore de justificatif ?",
    "Où en est le budget du prochain événement ?",
    "Comment faire une demande de remboursement ?",
  ],
  secretaire: [
    "Où trouver le dernier compte rendu d'AG ?",
    "Quelles obligations légales dois-je suivre cette année ?",
    "Quelles tâches n'ont pas de responsable ?",
  ],
  respo_event: [
    "Que faut-il préparer pour le prochain événement ?",
    "Qui sont les bénévoles et partenaires du dernier événement ?",
    "Quelles leçons tirer du dernier événement ?",
  ],
};

const MAX = 6;
const MIN = 4;

const GENERIQUES = [
  "Quels sont les contacts clés à connaître ?",
  "Comment faire une demande de remboursement ?",
  "Quel budget a été validé pour le gala ?",
  "Qui est le traiteur et à quel tarif ?",
  "Quelles sont les prochaines échéances importantes ?",
];

/** 4 à 6 questions adaptées au rôle et au contenu réel de l'asso, complétées par des questions génériques. */
export function suggestions(c: ContexteAsso): string[] {
  const liste: string[] = [];
  const dirige = c.role === "bureau" || c.role === "ancien" || c.role === "admin_espace";

  // Le poste passe en premier : deux questions qui lui parlent, puis le contenu réel de l'asso.
  if (c.poste && Object.hasOwn(PAR_POSTE, c.poste)) liste.push(...PAR_POSTE[c.poste].slice(0, 2));

  if (c.obligationsEnRetard.length > 0) {
    liste.push(`Où en est « ${c.obligationsEnRetard[0].replace(/[ ]+/g, " ").trim()} » ?`);
  }
  if (c.postesAnciens.length > 0) {
    const poste = c.postesAnciens.find((p) => /tr[ée]sori/i.test(p)) ?? c.postesAnciens[0];
    liste.push(`Qui était ${poste.toLowerCase()} avant moi ?`);
  }
  if (c.dernierEvenement) liste.push(`Résume le dernier événement : ${c.dernierEvenement}`);
  if (c.evenementAVenir) liste.push("Que faut-il préparer pour le prochain événement ?");
  if (dirige) liste.push("Quelles obligations légales dois-je suivre cette année ?");
  else liste.push("Par où commencer quand on arrive dans l'asso ?");

  for (const g of GENERIQUES) {
    if (liste.length >= MIN) break;
    liste.push(g);
  }
  return [...new Set(liste)].slice(0, MAX);
}
