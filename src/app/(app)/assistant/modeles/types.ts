export const MODELES = {
  mairie: {
    label: "Mairie : demande de salle ou d'autorisation",
    destinataire: "la mairie",
    requete: "réservation salle autorisation mairie campus convention",
    consigne: "une demande de mise à disposition de salle ou d'autorisation pour un événement de l'association",
  },
  partenaire: {
    label: "Partenaire : demande de sponsoring ou de partenariat",
    destinataire: "un partenaire ou sponsor",
    requete: "partenaire sponsor partenariat contrepartie convention",
    consigne: "une demande de partenariat ou de sponsoring (contreparties proposées, historique de la relation si connu)",
  },
  traiteur: {
    label: "Traiteur : demande de devis ou relance",
    destinataire: "le traiteur",
    requete: "traiteur devis cocktail couverts tarif acompte",
    consigne: "une demande de devis ou une relance auprès du traiteur habituel de l'association (tarifs et historique connus)",
  },
} as const;

export type TypeModele = keyof typeof MODELES;
