/**
 * Registre des modules d'AssoHUB : source unique pour le store, le menu, la palette et l'accueil.
 * Le socle est toujours actif ; les autres modules s'installent par asso.
 */
import type { NomIcone } from "@/components/ui/Icone";

export const CATEGORIES = {
  socle: "Socle",
  memoire: "Mémoire et transmission",
  organisation: "Organisation",
  gestion: "Gestion",
  reseau: "Réseau",
} as const;

export type Categorie = keyof typeof CATEGORIES;

export type Module = {
  /** Identifiant stable, enregistré en base : ne jamais le renommer. */
  id: string;
  nom: string;
  description: string;
  icone: NomIcone;
  categorie: Categorie;
  /** Pages du module ; la première est son entrée. Chaque préfixe couvre ses sous-pages. */
  routes: [string, ...string[]];
  /** Rôles qui voient le module ; absent = tous. La sécurité reste assurée par les pages et la RLS. */
  roles?: ("admin_espace" | "bureau" | "ancien" | "membre")[];
  /** Modules à installer avec celui-ci. */
  requiert?: string[];
};

export const MODULES: Module[] = [
  // Socle
  { id: "accueil", nom: "Accueil", description: "Tableau de bord de l'association.", icone: "accueil", categorie: "socle", routes: ["/accueil"] },
  { id: "recherche", nom: "Recherche", description: "Tout retrouver, avec Ctrl+K.", icone: "recherche", categorie: "socle", routes: ["/recherche"] },
  { id: "notifications", nom: "Notifications", description: "Ce qui demande votre attention.", icone: "alerte", categorie: "socle", routes: ["/notifications"] },
  { id: "espaces", nom: "Espace", description: "L'espace et ses associations.", icone: "personnes", categorie: "socle", routes: ["/espaces"] },
  { id: "cloud", nom: "Cloud", description: "Documents classés par poste, masqués à l'import.", icone: "dossier", categorie: "socle", routes: ["/cloud"] },
  { id: "annonces", nom: "Annonces", description: "Les messages de l’espace à toutes les assos.", icone: "message", categorie: "socle", routes: ["/annonces"] },
  { id: "aide", nom: "Aide", description: "Prendre en main l'application.", icone: "livre", categorie: "socle", routes: ["/aide", "/sante"] },
  { id: "modules", nom: "Modules", description: "Le store : installer ou retirer des modules.", icone: "plus", categorie: "socle", routes: ["/modules"] },

  // Mémoire et transmission
  { id: "assistant", nom: "Assistant", description: "Poser une question, obtenir la réponse avec ses sources.", icone: "message", categorie: "memoire", routes: ["/assistant", "/brief"] },
  { id: "wiki", nom: "Wiki", description: "Fiches sur les procédures, contacts et partenaires.", icone: "livre", categorie: "memoire", routes: ["/wiki"] },
  { id: "passation", nom: "Passation", description: "Transmettre chaque poste au prochain bureau.", icone: "fleche", categorie: "memoire", routes: ["/passation", "/anciens", "/mandats"], roles: ["admin_espace", "bureau", "ancien"] },
  { id: "journal", nom: "Journal", description: "Qui a déposé, supprimé ou transféré.", icone: "horloge", categorie: "memoire", routes: ["/journal"], roles: ["bureau"] },

  // Organisation
  { id: "evenements", nom: "Événements", description: "Préparer, publier et faire le bilan.", icone: "calendrier", categorie: "organisation", routes: ["/evenements"] },
  { id: "calendrier", nom: "Calendrier", description: "Conflits, échéances et obligations.", icone: "calendrier", categorie: "organisation", routes: ["/calendrier"] },
  { id: "reunions", nom: "Réunions", description: "Ordres du jour, comptes rendus et assemblées.", icone: "personnes", categorie: "organisation", routes: ["/reunions", "/ag", "/sondages"] },
  { id: "taches", nom: "Tâches", description: "Actions du bureau et suivi de chacun.", icone: "coche", categorie: "organisation", routes: ["/taches"] },
  { id: "materiel", nom: "Matériel", description: "Inventaire et prêts.", icone: "dossier", categorie: "organisation", routes: ["/materiel"] },

  // Gestion
  { id: "tresorerie", nom: "Trésorerie", description: "Budgets, dépenses, justificatifs et bilan.", icone: "euro", categorie: "gestion", routes: ["/tresorerie"], roles: ["bureau", "ancien"] },
  { id: "adhesions", nom: "Adhésions", description: "Adhérents et cotisations.", icone: "personnes", categorie: "gestion", routes: ["/adhesions"] },
  { id: "contrats", nom: "Contrats", description: "Contrats et leurs échéances.", icone: "document", categorie: "gestion", routes: ["/contrats"] },

  // Réseau
  { id: "partenaires", nom: "Partenaires", description: "Contacts, conventions et suivi.", icone: "personnes", categorie: "reseau", routes: ["/partenaires"] },
  { id: "entraide", nom: "Entraide", description: "Compétences et matériel partagés entre assos.", icone: "plus", categorie: "reseau", routes: ["/entraide"] },
  { id: "demandes", nom: "Demandes", description: "Salles et subventions auprès de l’espace.", icone: "message", categorie: "reseau", routes: ["/demandes"] },
];

const sous = (chemin: string, racine: string) => chemin === racine || chemin.startsWith(`${racine}/`);

/** Module auquel appartient une page, ou `undefined` (pages publiques, compte…). */
export const moduleDeRoute = (chemin: string) => MODULES.find((m) => m.routes.some((r) => sous(chemin, r)));

/**
 * Modules à proposer à un rôle. `installes` null = pas encore de choix enregistré : tout est actif.
 */
export function modulesVisibles(role: string, installes: Iterable<string> | null = null) {
  const choisis = installes === null ? null : new Set(installes);
  return MODULES.filter(
    (m) =>
      (!m.roles || (m.roles as string[]).includes(role)) &&
      (m.categorie === "socle" || choisis === null || choisis.has(m.id)),
  );
}
