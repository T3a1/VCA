export const POSTES: Record<string, { label: string; checklist: string[] }> = {
  president: {
    label: "Président",
    checklist: ["Rencontrer le sortant et lire le dernier bilan moral", "Récupérer les accès (compte asso, Discord, boîte mail)", "Relire les statuts et le règlement intérieur", "Présenter le nouveau bureau à l'administration", "Fixer les priorités du mandat"],
  },
  tresorier: {
    label: "Trésorier",
    checklist: ["Obtenir la signature bancaire et les accès à la banque", "Récupérer le budget en cours et les justificatifs", "Lister les factures et remboursements en attente", "Vérifier les subventions demandées et leurs échéances", "Mettre à jour les procédures de dépense"],
  },
  secretaire: {
    label: "Secrétaire",
    checklist: ["Récupérer les comptes rendus et la liste des membres", "Mettre à jour la déclaration en préfecture si besoin", "Planifier la prochaine assemblée générale", "Reprendre la boîte mail et le calendrier", "Archiver les documents dans le cloud"],
  },
  respo_event: {
    label: "Respo événements",
    checklist: ["Récupérer le calendrier des événements à venir", "Lister les partenaires et contacts (traiteur, salles)", "Reprendre les réservations de salles et autorisations", "Récupérer les bilans des derniers événements", "Prévoir les rappels et la communication"],
  },
};

export type ItemChecklist = { label: string; fait: boolean };
export type Message = { role: "assistant" | "user"; content: string };
