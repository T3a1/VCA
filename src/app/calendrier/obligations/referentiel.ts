export type TypeAsso = "etudiante" | "sportive" | "quartier" | "culturelle" | "caritative";

export type Obligation = {
  titre: string;
  description: string;
  mois: number; // échéance annuelle : fin de ce mois
  types?: TypeAsso[]; // absent = toutes les assos
};

/** Repères indicatifs : les dates exactes dépendent des statuts et des financeurs. */
export const REFERENTIEL: Obligation[] = [
  { titre: "Assemblée générale annuelle", description: "Convoquer selon les statuts, voter les rapports, archiver le compte rendu.", mois: 6 },
  { titre: "Approbation des comptes", description: "Bilan et compte de résultat présentés et votés en AG.", mois: 6 },
  { titre: "Déclaration des dirigeants en préfecture", description: "Tout changement de bureau se déclare sous 3 mois (service en ligne du greffe des associations).", mois: 9 },
  { titre: "Assurance responsabilité civile", description: "Renouveler le contrat et vérifier la couverture des événements.", mois: 8 },
  { titre: "Demandes de subventions", description: "Déposer les dossiers (mairie, département) avec budget prévisionnel.", mois: 12 },
  { titre: "Dossier FSDIE", description: "Financement des projets étudiants auprès de l'université.", mois: 10, types: ["etudiante"] },
  { titre: "Affiliation et licences", description: "Réaffiliation à la fédération, licences et certificats des adhérents.", mois: 9, types: ["sportive"] },
  { titre: "Reçus fiscaux et déclaration des dons", description: "Émettre les reçus et déclarer le montant total des dons à l'administration fiscale.", mois: 5, types: ["caritative"] },
  { titre: "Droits d'auteur (SACEM)", description: "Déclarer les événements avec musique ou spectacle.", mois: 9, types: ["culturelle", "etudiante"] },
  { titre: "Autorisations d'occupation de l'espace public", description: "Demander en mairie pour les fêtes et vide-greniers.", mois: 3, types: ["quartier"] },
];

export const obligationsPour = (type: TypeAsso) => REFERENTIEL.filter((o) => !o.types || o.types.includes(type));

/** Dernier jour du mois, pour l'année scolaire (septembre → août) contenant `jour` ("AAAA-MM-JJ"). */
export function echeance(mois: number, jour: string) {
  const [a, m] = jour.split("-").map(Number);
  const rentree = m >= 9 ? a : a - 1;
  const annee = mois >= 9 ? rentree : rentree + 1;
  return new Date(Date.UTC(annee, mois, 0)).toISOString().slice(0, 10);
}
