/**
 * Registre des modules d'AssoHUB : source unique pour le store, le menu, la palette et l'accueil.
 * Le socle est toujours actif ; les autres modules s'installent par asso.
 */
import type { LienNav } from "@/components/ui/AppLayout";
import type { NomIcone } from "@/components/ui/Icone";

export const CATEGORIES = {
  socle: "Socle",
  memoire: "Mémoire",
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
  { id: "notifications", nom: "Notifications", description: "Ce qui demande ton attention.", icone: "cloche", categorie: "socle", routes: ["/notifications/centre", "/notifications"] },
  { id: "espaces", nom: "Espace", description: "L'espace et ses associations.", icone: "personnes", categorie: "socle", routes: ["/espaces"] },
  { id: "cloud", nom: "Cloud", description: "Documents classés par poste, masqués à l'import.", icone: "dossier", categorie: "socle", routes: ["/cloud"] },
  { id: "annonces", nom: "Annonces", description: "Les messages de l’espace à toutes les assos.", icone: "megaphone", categorie: "socle", routes: ["/annonces"] },
  { id: "aide", nom: "Aide", description: "Prendre en main l'application.", icone: "livre", categorie: "socle", routes: ["/aide"] },
  { id: "options", nom: "Options", description: "Affichage, langue et accessibilité.", icone: "reglage", categorie: "socle", routes: ["/options"] },
  { id: "modules", nom: "Modules", description: "Le store : installer ou retirer des modules.", icone: "reglage", categorie: "socle", routes: ["/modules"] },

  // Mémoire et transmission
  { id: "assistant", nom: "Assistant", description: "Poser une question, obtenir la réponse avec ses sources.", icone: "message", categorie: "memoire", routes: ["/assistant"] },
  { id: "wiki", nom: "Wiki", description: "Fiches sur les procédures, contacts et partenaires.", icone: "livre", categorie: "memoire", routes: ["/wiki"] },
  { id: "passation", nom: "Passation", description: "Transmettre chaque poste au prochain bureau.", icone: "fleche", categorie: "memoire", routes: ["/passation", "/brief", "/sante", "/anciens", "/mandats"], roles: ["admin_espace", "bureau", "ancien"] },
  { id: "journal", nom: "Journal", description: "Qui a déposé, supprimé ou transféré.", icone: "bouclier", categorie: "memoire", routes: ["/journal"], roles: ["bureau"] },

  // Organisation
  { id: "evenements", nom: "Événements", description: "Préparer, publier et faire le bilan.", icone: "calendrier", categorie: "organisation", routes: ["/evenements"] },
  { id: "calendrier", nom: "Calendrier", description: "Conflits, échéances et obligations.", icone: "calendrier", categorie: "organisation", routes: ["/calendrier"] },
  { id: "reunions", nom: "Réunions", description: "Ordres du jour, comptes rendus et assemblées.", icone: "personnes", categorie: "organisation", routes: ["/reunions", "/ag", "/sondages"] },
  { id: "taches", nom: "Tâches", description: "Actions du bureau et suivi de chacun.", icone: "coche", categorie: "organisation", routes: ["/taches"] },
  { id: "materiel", nom: "Matériel", description: "Inventaire et prêts.", icone: "boite", categorie: "organisation", routes: ["/materiel"] },

  // Gestion
  { id: "frais", nom: "Notes de frais", description: "Déposer un justificatif, le bureau valide et rembourse.", icone: "euro", categorie: "gestion", routes: ["/tresorerie/frais"] },
  { id: "subventions", nom: "Subventions", description: "Demandes, montants accordés, pièces et échéances.", icone: "euro", categorie: "gestion", routes: ["/tresorerie/subventions"], roles: ["bureau", "ancien"] },
  { id: "caisse", nom: "Caisse", description: "Comptage des espèces billet par billet, écarts et historique.", icone: "euro", categorie: "gestion", routes: ["/tresorerie/caisse"], roles: ["bureau", "ancien"] },
  { id: "tresorerie", nom: "Trésorerie", description: "Budgets, dépenses, justificatifs et bilan.", icone: "euro", categorie: "gestion", routes: ["/tresorerie"], roles: ["bureau", "ancien"] },
  { id: "adhesions", nom: "Adhésions", description: "Adhérents et cotisations.", icone: "carte", categorie: "gestion", routes: ["/adhesions"] },
  { id: "modeles", nom: "Modèles", description: "Convocations, PV, attestations : documents types à remplir.", icone: "livre", categorie: "gestion", routes: ["/modeles"], roles: ["admin_espace", "bureau"] },
  { id: "contrats", nom: "Contrats", description: "Contrats et leurs échéances.", icone: "tampon", categorie: "gestion", routes: ["/contrats"] },

  { id: "impact", nom: "Impact", description: "Chiffres d’impact sur 12 mois et résumé pour les subventions.", icone: "coeur", categorie: "gestion", routes: ["/impact"], roles: ["admin_espace", "bureau"] },

  // Réseau
  { id: "contacts", nom: "Contacts clés", description: "Annuaire validé par le bureau, appel et mail en un clic.", icone: "personnes", categorie: "reseau", routes: ["/contacts"] },
  { id: "partenaires", nom: "Partenaires", description: "Contacts, conventions et suivi.", icone: "poignee", categorie: "reseau", routes: ["/partenaires"] },
  { id: "entraide", nom: "Entraide", description: "Compétences et matériel partagés entre assos.", icone: "coeur", categorie: "reseau", routes: ["/entraide"] },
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

/** Modules qui sortent du menu : Recherche et Notifications vivent dans l'en-tête, Modules et Aide en bas. */
const EN_ENTETE = new Set(["recherche", "notifications"]);
const EN_BAS = ["modules", "options", "aide"];

const lien = (m: Module, masque = false): LienNav => ({
  masque,
  href: m.routes[0],
  label: m.nom,
  icone: m.icone,
  aussi: m.routes.slice(1),
});

/**
 * Menu du rôle, groupé par catégorie dans l'ordre de CATEGORIES (le socle n'a pas de titre),
 * puis un dernier groupe sans titre : Modules et Aide. `installes` null = tout est actif.
 */
export function navigation(role: string, installes: string[] | null): { titre: string | null; liens: LienNav[] }[] {
  // Les modules retirés restent dans la liste, marqués `masque` : le menu les replie en douceur.
  const actifs = new Set(modulesVisibles(role, installes).map((m) => m.id));
  const visibles = modulesVisibles(role, null).filter((m) => !EN_ENTETE.has(m.id));
  const groupes = (Object.keys(CATEGORIES) as Categorie[]).map((c) => ({
    titre: c === "socle" ? null : CATEGORIES[c],
    liens: visibles.filter((m) => m.categorie === c && !EN_BAS.includes(m.id)).map((m) => lien(m, !actifs.has(m.id))),
  }));
  const bas = EN_BAS.flatMap((id) => visibles.filter((m) => m.id === id)).map((m) => lien(m, !actifs.has(m.id)));
  return [...groupes, { titre: null, liens: bas }].filter((g) => g.liens.length > 0);
}

/** Un lien reste affiché s'il n'appartient à aucun module, ou à un module proposé à ce rôle et installé. */
export function lienActif(href: string, role: string, installes: string[] | null) {
  const module = moduleDeRoute(href.split("?")[0]);
  return !module || modulesVisibles(role, installes).includes(module);
}
