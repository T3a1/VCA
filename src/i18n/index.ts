/** Interface en anglais : dictionnaire français -> anglais, sans bibliothèque. Un texte absent reste en français. */
export type Lang = "fr" | "en";
export const COOKIE_LANGUE = "lang";

const EN: Record<string, string> = {
  // Menu et modules
  Accueil: "Home", Recherche: "Search", Notifications: "Notifications", Espace: "Space", Cloud: "Cloud", Annonces: "Announcements",
  Aide: "Help", Modules: "Modules", Assistant: "Assistant", Wiki: "Wiki", Passation: "Handover", Journal: "Activity log",
  "Événements": "Events", Calendrier: "Calendar", "Réunions": "Meetings", "Tâches": "Tasks", "Matériel": "Equipment",
  "Notes de frais": "Expense claims", Subventions: "Grants", Caisse: "Cash box", "Trésorerie": "Treasury", "Adhésions": "Memberships",
  "Modèles": "Templates", Contrats: "Contracts", Impact: "Impact", "Contacts clés": "Key contacts", Partenaires: "Partners",
  Entraide: "Peer help", Demandes: "Requests", "Accès à transmettre": "Access to hand over", AG: "General assembly", Agenda: "Agenda",
  Agents: "Agents", Anciens: "Alumni", "Année": "Year", Annuaire: "Directory", Bilan: "Review", Brief: "Brief", Checklist: "Checklist",
  "Clôture": "Closing", "Cohérence": "Consistency", Corbeille: "Trash", "Décisions": "Decisions", "Démarrer une asso": "Start an association",
  "Départ": "Departure", "Détail": "Details", Discuter: "Chat", Documents: "Documents", Dossier: "Folder", "Échéances": "Deadlines",
  Export: "Export", "Fédération": "Federation", Fiches: "Pages", Frise: "Timeline", Inscriptions: "Registrations", Lieux: "Venues",
  Mandats: "Terms of office", Manques: "Gaps", "Mes conversations": "My conversations", "Mes tâches": "My tasks", Obligations: "Obligations",
  "Page publique": "Public page", Postes: "Roles", "Questions sans réponse": "Unanswered questions", Quiz: "Quiz", "Santé": "Health",
  Sondages: "Polls", Tableau: "Board", "Tableau de bord": "Dashboard", "Toutes les tâches": "All tasks", "Vue d'ensemble": "Overview",
  Statistiques: "Statistics", Organisation: "Organization", "Réseau": "Network", "Mémoire": "Memory", Gestion: "Management", "Vie de l'asso": "Association life",
  // Cadre et réglages
  Retour: "Back", "Toutes les rubriques": "All sections", Plus: "More", "Mon compte": "My account", "Se déconnecter": "Sign out",
  "Aller au contenu": "Skip to content", Menu: "Menu", Fermer: "Close", "Navigation principale": "Main navigation",
  "Accès rapides": "Quick access", "Mode sombre": "Dark mode", "Mode clair": "Light mode", Langue: "Language",
  Options: "Settings", "Affichage, langue et accessibilité.": "Display, language and accessibility.",
  Affichage: "Display", "Thème de l'interface": "Interface theme", Clair: "Light", Sombre: "Dark", Automatique: "Automatic",
  Accessibilité: "Accessibility", "Taille du texte": "Text size", Normale: "Normal", Grande: "Large", "Très grande": "Extra large",
  "Réduire les animations": "Reduce motion", "Supprime les mouvements et transitions.": "Removes movement and transitions.",
  "Contraste renforcé": "High contrast", "Bordures et textes plus marqués.": "Stronger borders and text.",
  "Ces choix sont enregistrés dans ce navigateur et dans ton profil.": "These choices are saved in this browser and in your profile.",
  "Interligne large": "Wide line spacing", "Aère les paragraphes pour faciliter la lecture.": "Adds space between lines to ease reading.",
  "Police lisible": "Readable font", "Police à larges formes et espacement des lettres, utile en cas de dyslexie.": "Wide-shaped font with extra letter spacing, helpful with dyslexia.",
  "Liens toujours soulignés": "Always underline links", "Les liens se repèrent sans dépendre de la couleur.": "Links stand out without relying on color.",
  "Raccourcis clavier": "Keyboard shortcuts", "ouvrir la recherche": "open search",
  "déplacer une tuile de l'accueil (en mode personnalisation)": "move a home tile (in customization mode)",
  "Activer les raccourcis clavier": "Enable keyboard shortcuts", "Désactive Ctrl+K ; le bouton Rechercher reste disponible.": "Turns off Ctrl+K; the Search button stays available.",
  "Remet les tuiles de l'accueil dans leur disposition d'origine.": "Puts the home tiles back in their original layout.",
  "Réinitialiser l'accueil": "Reset home", "Choisir les catégories de notifications": "Choose notification categories",
  "Compte et données": "Account and data", "Nom, mot de passe et suppression du compte": "Name, password and account deletion",
  "Exporter mes données": "Export my data",
  Asso: "Club", Changer: "Switch", Rechercher: "Search",
  "Prochaines réunions": "Upcoming meetings", "À venir": "Coming up", "Activité récente": "Recent activity", "En chiffres": "Key figures", Budget: "Budget",
  "Toutes mes tâches": "All my tasks", "à traiter sous 60 jours": "due within 60 days", Accès: "Access", "sans repreneur": "without a successor",
  "à venir": "upcoming", "dans la mémoire": "in the memory",
  "Déposer un document": "Upload a document", "Préparer un événement": "Plan an event", "Poser une question": "Ask a question", "Préparer la passation": "Prepare the handover",
  "Voir la passation": "View the handover", "Retrouver un document": "Find a document", "Voir le calendrier": "View the calendar",
  // États vides et pages
  "Rien en attente.": "Nothing pending.", "Aucun budget pour le moment.": "No budget yet.",
  "Les agents sont réservés au bureau.": "Agents are reserved for the board.",
  "Pas encore d'activité à compter.": "No activity to count yet.",
  "Statistiques d'usage": "Usage statistics", "Chiffres clés": "Key figures",
};

/** Traduit un texte français ; renvoie le texte tel quel si la langue est le français ou si la traduction manque. */
export const traduire = (texte: string, lang: Lang): string => (lang === "en" ? (EN[texte] ?? texte) : texte);

export const langueValide = (v: string | undefined | null): Lang => (v === "en" ? "en" : "fr");
