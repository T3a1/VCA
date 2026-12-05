/** Publication Discord (serveur uniquement) : message par webhook, événement programmé par le bot. */

const API = "https://discord.com/api/v10";

/** Variables absentes parmi celles demandées : pour dire clairement ce qui reste à configurer. */
export const manquantes = (...noms: string[]) => noms.filter((n) => !process.env[n]);

export const publicationManquantes = () =>
  manquantes("DISCORD_WEBHOOK_URL", "DISCORD_BOT_TOKEN", "DISCORD_GUILD_ID");

export type EvenementDiscord = {
  titre: string;
  description: string | null;
  lieu: string | null;
  debut: string;
  fin: string;
  asso: string | null;
};

async function poster(url: string, corps: unknown, headers: Record<string, string> = {}) {
  const reponse = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(corps),
    signal: AbortSignal.timeout(10_000),
  });
  if (!reponse.ok) {
    throw new Error(`Discord ${reponse.status}: ${(await reponse.text()).slice(0, 200)}`);
  }
  return (await reponse.json()) as { id: string };
}

const horodatage = (iso: string) => `<t:${Math.floor(Date.parse(iso) / 1000)}:F>`;

/** Poste un texte via le webhook et renvoie l'id du message. */
export async function envoyerWebhook(contenu: string): Promise<string> {
  const webhook = process.env.DISCORD_WEBHOOK_URL;
  if (!webhook) throw new Error("DISCORD_WEBHOOK_URL manquante");

  const url = new URL(webhook);
  url.searchParams.set("wait", "true"); // sans ça, Discord ne renvoie pas le message
  // allowed_mentions vide : un titre contenant @everyone ne notifie personne.
  const { id } = await poster(url.toString(), {
    content: contenu.slice(0, 2000),
    allowed_mentions: { parse: [] },
  });
  return id;
}

/** Poste l'annonce d'un événement et renvoie l'id du message. */
export async function envoyerMessage(e: EvenementDiscord): Promise<string> {
  const contenu = [
    `📣 **${e.titre}**${e.asso ? ` — ${e.asso}` : ""}`,
    `🗓️ ${horodatage(e.debut)} → ${horodatage(e.fin)}`,
    e.lieu && `📍 ${e.lieu}`,
    e.description && `\n${e.description}`,
  ]
    .filter(Boolean)
    .join("\n");

  return envoyerWebhook(contenu);
}

/** Crée l'événement programmé du serveur (type externe) et renvoie son id. */
export async function creerEvenementProgramme(e: EvenementDiscord): Promise<string> {
  const jeton = process.env.DISCORD_BOT_TOKEN;
  const serveur = process.env.DISCORD_GUILD_ID;
  if (!jeton || !serveur) throw new Error("DISCORD_BOT_TOKEN ou DISCORD_GUILD_ID manquant");

  const { id } = await poster(
    `${API}/guilds/${serveur}/scheduled-events`,
    {
      name: e.titre.slice(0, 100),
      description: e.description?.slice(0, 1000) || undefined,
      scheduled_start_time: e.debut,
      scheduled_end_time: e.fin,
      privacy_level: 2, // membres du serveur
      entity_type: 3, // externe
      entity_metadata: { location: (e.lieu || "À préciser").slice(0, 100) },
    },
    { Authorization: `Bot ${jeton}` },
  );
  return id;
}

export { signatureValide, repondreDepuisMemoire, envoyerReponse, enregistrerCommande } from "./bot";
export { COMMANDES_LISTE, repondreListe, type CommandeListe } from "./commandes";
