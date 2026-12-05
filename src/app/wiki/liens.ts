import type { LienNav } from "@/components/ui";

// Sans groupe : toujours visible ; les autres sont repliés.
export const LIENS: LienNav[] = [
  { href: "/accueil", label: "Accueil" },
  { href: "/recherche", label: "Recherche" },
  { href: "/espaces", label: "Espace", groupe: "Aide et espace" },
  { href: "/cloud", label: "Cloud" },
  { href: "/wiki", label: "Wiki" },
  { href: "/assistant", label: "Assistant" },
  { href: "/evenements", label: "Événements" },
  { href: "/calendrier", label: "Calendrier" },
  { href: "/reunions", label: "Réunions", groupe: "Vie de l’asso" },
  { href: "/passation", label: "Passation" },
  { href: "/brief", label: "Brief", groupe: "Relève" },
  { href: "/quiz", label: "Quiz", groupe: "Relève" },
  { href: "/journal", label: "Journal", groupe: "Aide et espace" },
  { href: "/partenaires", label: "Partenaires", groupe: "Vie de l’asso" },
  { href: "/tresorerie", label: "Trésorerie", groupe: "Vie de l’asso" },
  { href: "/sante", label: "Santé", groupe: "Relève" },
  { href: "/aide", label: "Aide", groupe: "Aide et espace" },
  { href: "/mandats", label: "Mandats", groupe: "Relève" },
  { href: "/anciens", label: "Anciens", groupe: "Relève" },
  { href: "/ag", label: "Assemblée générale", groupe: "Vie de l’asso" },
  { href: "/adhesions", label: "Adhésions", groupe: "Vie de l’asso" },
  { href: "/sondages", label: "Sondages", groupe: "Vie de l’asso" },
  { href: "/materiel", label: "Matériel", groupe: "Vie de l’asso" },
  { href: "/contrats", label: "Contrats", groupe: "Vie de l’asso" },
];
