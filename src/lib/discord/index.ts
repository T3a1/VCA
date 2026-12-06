/** Publication Discord (serveur uniquement) : message par webhook, événement programmé par le bot. */

import { lireSecret } from "@/lib/extensions/serveur";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createAdminClient } from "@/lib/supabase/admin";

const API = "https://discord.com/api/v10";

/** Variables absentes parmi celles demandées : pour dire clairement ce qui reste à configurer. */
export const manquantes = (...noms: string[]) => noms.filter((n) => !process.env[n]);

/** Le webhook propre à l'asso (s'il existe) dispense de DISCORD_WEBHOOK_URL. */
export const publicationManquantes = (webhookAsso?: string | null) =>
  manquantes(...(webhookAsso ? [] : ["DISCORD_WEBHOOK_URL"]), "DISCORD_BOT_TOKEN", "DISCORD_GUILD_ID");

/** Webhook Discord valide : https, hôte discord.com, chemin /api/webhooks/<id>/<jeton> (n'appelle pas n'importe quelle URL). */
export function webhookValide(valeur: string): boolean {
  try {
    const u = new URL(valeur);
    return (
      u.protocol === "https:" &&
      /^(?:(?:canary|ptb)\.)?discord(?:app)?\.com$/.test(u.hostname) &&
      /^\/api(?:\/v\d+)?\/webhooks\/\d+\/[\w-]+\/?$/.test(u.pathname)
    );
  } catch {
    return false;
  }
}

/** Version affichable d'un webhook : le jeton ne sort jamais en clair. */
export function masquerWebhook(valeur: string): string {
  const id = /\/webhooks\/(\d+)\//.exec(valeur)?.[1];
  return id ? `discord.com/api/webhooks/${id}/••••••••` : "••••••••";
}

/** Webhook enregistré pour l'asso (service role : colonne non lisible côté utilisateur). Null si absent ou schéma non migré. */
export async function webhookAsso(assoId: string): Promise<string | null> {
  // L'extension Discord du store prime ; l'ancien réglage des paramètres de l'asso reste le repli.
  const extension = await lireSecret(assoId, "discord", "webhook").catch(() => null);
  if (extension) return extension;
  const { data, error } = await createAdminClient()
    .from("assos")
    .select("discord_webhook_url")
    .eq("id", assoId)
    .maybeSingle();
  if (error) {
    if (!schemaAbsent(error)) console.error(`assos: ${error.message}`);
    return null;
  }
  return data?.discord_webhook_url?.trim() || null;
}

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

/** Poste un texte via le webhook (celui de l'asso, sinon DISCORD_WEBHOOK_URL) et renvoie l'id du message. */
export async function envoyerWebhook(contenu: string, webhookUrl?: string | null): Promise<string> {
  const webhook = webhookUrl || process.env.DISCORD_WEBHOOK_URL;
  if (!webhook) throw new Error("Aucun webhook Discord : renseigne-le dans les paramètres de l'asso ou DISCORD_WEBHOOK_URL");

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
export async function envoyerMessage(e: EvenementDiscord, webhookUrl?: string | null): Promise<string> {
  const contenu = [
    `📣 **${e.titre}**${e.asso ? ` — ${e.asso}` : ""}`,
    `🗓️ ${horodatage(e.debut)} → ${horodatage(e.fin)}`,
    e.lieu && `📍 ${e.lieu}`,
    e.description && `\n${e.description}`,
  ]
    .filter(Boolean)
    .join("\n");

  return envoyerWebhook(contenu, webhookUrl);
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
