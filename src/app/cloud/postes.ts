export const POSTES: { poste: string | null; nom: string }[] = [
  { poste: null, nom: "Commun" },
  { poste: "president", nom: "Présidence" },
  { poste: "tresorier", nom: "Trésorerie" },
  { poste: "secretaire", nom: "Secrétariat" },
  { poste: "communication", nom: "Communication" },
  { poste: "respo_event", nom: "Événements" },
];

export const ERREURS: Record<string, string> = {
  droits: "Vous n'avez pas les droits pour cette action.",
  fichier: "Fichier absent, vide ou introuvable.",
  taille: "Fichier trop lourd (4 Mo maximum).",
  format: "Format non pris en charge (PDF, DOCX, MD, TXT, mail .eml, export Discord ou Slack).",
  enregistrement: "L'enregistrement a échoué.",
  lecture: "Fichier illisible : vérifiez qu'il n'est pas abîmé ou protégé.",
  indexation: "L'indexation a échoué, réessayez dans un instant.",
};
