export const RETOURS: Record<string, { ton: "succes" | "erreur"; texte: string }> = {
  creee: { ton: "succes", texte: "Demande créée." },
  enregistree: { ton: "succes", texte: "Modifications enregistrées." },
  supprimee: { ton: "succes", texte: "Demande supprimée." },
  piece: { ton: "succes", texte: "Pièce ajoutée." },
  champs: { ton: "erreur", texte: "Vérifie le titre, les montants et les dates." },
  fichier: { ton: "erreur", texte: "Pièce refusée : PDF, PNG, JPG ou DOCX de 6 Mo maximum." },
  droits: { ton: "erreur", texte: "Action impossible avec tes droits." },
};
