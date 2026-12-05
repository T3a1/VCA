export const POSTES: { poste: string | null; nom: string }[] = [
  { poste: null, nom: "Commun" },
  { poste: "president", nom: "Présidence" },
  { poste: "tresorier", nom: "Trésorerie" },
  { poste: "secretaire", nom: "Secrétariat" },
  { poste: "communication", nom: "Communication" },
  { poste: "respo_event", nom: "Événements" },
];

/** Extensions acceptées et valeur `source_type` correspondante. */
export const SOURCES: Record<string, "pdf" | "docx" | "md" | "txt" | "discord"> = {
  pdf: "pdf",
  docx: "docx",
  md: "md",
  txt: "txt",
  json: "discord",
};

export const TAILLE_MAX = 4 * 1024 * 1024; // limite de corps de requête Vercel
