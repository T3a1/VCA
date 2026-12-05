// Modèles d'asso : dossiers et checklist de passation préremplis (BDE, sport, solidaire).
export const MODELES = {
  etudiante: {
    dossiers: ["Commun", "Trésorerie", "Secrétariat", "Événements", "Partenariats", "Subventions"],
    checklist: ["Déclarer le nouveau bureau en préfecture", "Transmettre la signature bancaire", "Reprendre le calendrier du gala et de l'intégration", "Remettre les contacts partenaires", "Vérifier l'assurance des événements"],
  },
  sportive: {
    dossiers: ["Commun", "Trésorerie", "Secrétariat", "Licences et certificats", "Créneaux et matchs", "Matériel"],
    checklist: ["Déclarer le nouveau bureau en préfecture", "Transmettre l'accès à la fédération", "Demander les créneaux avant le 30 juin", "Vérifier licences et certificats", "Faire l'inventaire du matériel"],
  },
  caritative: {
    dossiers: ["Commun", "Trésorerie", "Secrétariat", "Collectes", "Bénévoles", "Dons et reçus"],
    checklist: ["Déclarer le nouveau bureau en préfecture", "Transmettre le suivi des subventions", "Présenter les lieux de collecte", "Transmettre la liste des bénévoles", "Préparer les reçus de dons"],
  },
} as const;
