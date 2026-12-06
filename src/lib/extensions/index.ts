/**
 * Registre des extensions : services externes qu'une asso peut brancher (Discord, Instagram, Teams…).
 * Les champs `secret` ne quittent jamais le serveur : ils sont écrits et lus avec le service role.
 */
import type { NomIcone } from "@/components/ui/Icone";

export type Champ = {
  nom: string;
  label: string;
  aide?: string;
  /** Valeur confidentielle : jamais renvoyée au navigateur. */
  secret?: boolean;
  type: "url" | "texte";
  /** Pour `url` : domaines acceptés (le domaine lui-même et ses sous-domaines), en https. */
  hotes?: string[];
  /** Pour `url` : début de chemin imposé. */
  chemin?: string;
};

export type Extension = {
  /** Identifiant stable, enregistré en base : ne jamais le renommer. */
  id: string;
  nom: string;
  description: string;
  icone: NomIcone;
  /** webhook : AssoHUB publie lui-même ; copier : AssoHUB prépare le texte, on le colle sur le service. */
  publication: "webhook" | "copier";
  champs: Champ[];
};

export const EXTENSIONS: Extension[] = [
  {
    id: "discord",
    nom: "Discord",
    description: "Publier les annonces et rappels dans un salon de votre serveur.",
    icone: "message",
    publication: "webhook",
    champs: [
      {
        nom: "webhook",
        label: "Adresse du webhook",
        aide: "Paramètres du salon > Intégrations > Webhooks > Copier l’URL.",
        secret: true,
        type: "url",
        hotes: ["discord.com", "discordapp.com"],
        chemin: "/api/webhooks/",
      },
    ],
  },
  {
    id: "teams",
    nom: "Microsoft Teams",
    description: "Publier les annonces dans un canal Teams.",
    icone: "cloche",
    publication: "webhook",
    champs: [
      {
        nom: "webhook",
        label: "Adresse du webhook",
        aide: "Canal Teams > Workflows > « Publier dans un canal quand une demande webhook est reçue ».",
        secret: true,
        type: "url",
        hotes: ["webhook.office.com", "logic.azure.com", "api.powerplatform.com"],
      },
    ],
  },
  {
    id: "instagram",
    nom: "Instagram",
    description: "Préparer la légende et le visuel d’une annonce, à publier sur votre compte.",
    icone: "megaphone",
    publication: "copier",
    champs: [{ nom: "compte", label: "Compte", aide: "Sans le @.", type: "texte" }],
  },
  {
    id: "linkedin",
    nom: "LinkedIn",
    description: "Préparer le texte d’un post, à publier sur votre page.",
    icone: "megaphone",
    publication: "copier",
    champs: [{ nom: "page", label: "Page LinkedIn", type: "url", hotes: ["linkedin.com"] }],
  },
  {
    id: "facebook",
    nom: "Facebook",
    description: "Préparer le texte d’un post, à publier sur votre page.",
    icone: "megaphone",
    publication: "copier",
    champs: [{ nom: "page", label: "Page Facebook", type: "url", hotes: ["facebook.com", "fb.com"] }],
  },
];

export const extensionParId = (id: string) => EXTENSIONS.find((e) => e.id === id);

/** Message d'erreur si la valeur ne convient pas au champ, sinon null. */
export function validerChamp(champ: Champ, valeur: string): string | null {
  if (!valeur) return `${champ.label} : valeur manquante.`;
  if (valeur.length > 500) return `${champ.label} : trop long.`;
  if (champ.type === "texte") {
    return /^[A-Za-z0-9._-]{1,40}$/.test(valeur.replace(/^@/, "")) ? null : `${champ.label} : caractères non autorisés.`;
  }
  let url: URL;
  try {
    url = new URL(valeur);
  } catch {
    return `${champ.label} : adresse invalide.`;
  }
  // Le serveur appelle ces adresses : https, domaines listés, ni identifiants ni port.
  if (url.protocol !== "https:" || url.username || url.password || url.port) return `${champ.label} : adresse https sans identifiants requise.`;
  const hote = url.hostname.toLowerCase();
  if (champ.hotes && !champ.hotes.some((h) => hote === h || hote.endsWith(`.${h}`))) {
    return `${champ.label} : domaine non reconnu (${champ.hotes[0]} attendu).`;
  }
  if (champ.chemin && !url.pathname.startsWith(champ.chemin)) return `${champ.label} : adresse de webhook incorrecte.`;
  return null;
}

/** Valeurs envoyées par un formulaire, vérifiées : { valeurs } ou { erreur }. Un secret vide garde l'ancien. */
export function lireValeurs(ext: Extension, donnees: (nom: string) => string, secretsExistants: string[] = []) {
  const valeurs: Record<string, string> = {};
  for (const champ of ext.champs) {
    const brut = donnees(champ.nom).trim().replace(champ.type === "texte" ? /^@/ : /$^/, "");
    if (!brut && champ.secret && secretsExistants.includes(champ.nom)) continue;
    const erreur = validerChamp(champ, brut);
    if (erreur) return { erreur };
    valeurs[champ.nom] = brut;
  }
  return { valeurs };
}
