import { createPublicKey, verify } from "node:crypto";
import { askMemory } from "@/lib/ai";
import { createAdminClient } from "@/lib/supabase/admin";

/** Bot Discord (serveur uniquement) : commande /question qui répond depuis la mémoire de l'asso. */

const API = "https://discord.com/api/v10";
// Préfixe DER d'une clé publique Ed25519 brute de 32 octets.
const PREFIXE_SPKI = Buffer.from("302a300506032b6570032100", "hex");

/** Vérifie la signature Ed25519 d'une requête d'interaction Discord. */
export function signatureValide(corps: string, signature: string | null, horodatage: string | null): boolean {
  const cle = process.env.DISCORD_PUBLIC_KEY;
  if (!cle || !signature || !horodatage) return false;
  try {
    const publique = createPublicKey({
      key: Buffer.concat([PREFIXE_SPKI, Buffer.from(cle, "hex")]),
      format: "der",
      type: "spki",
    });
    return verify(null, Buffer.from(horodatage + corps), publique, Buffer.from(signature, "hex"));
  } catch {
    return false;
  }
}

/** Texte de réponse à une question posée depuis un serveur Discord. */
export async function repondreDepuisMemoire(guildId: string | undefined, question: string): Promise<string> {
  if (!guildId) return "Cette commande fonctionne uniquement sur un serveur.";

  const { data: asso } = await createAdminClient()
    .from("assos")
    .select("id")
    .eq("discord_guild_id", guildId)
    .maybeSingle();
  if (!asso) return "Ce serveur n'est relié à aucune asso AssoHUB.";

  try {
    const { answer, sources } = await askMemory(asso.id, question.slice(0, 1000), "membre");
    const titres = [...new Set(sources.map((s) => s.title))].slice(0, 5);
    const pied = titres.length ? `\n\n📄 Sources : ${titres.join(", ")}` : "";
    return (answer.slice(0, 1900 - pied.length) + pied).slice(0, 2000);
  } catch (erreur) {
    console.error(erreur);
    return "L'assistant est indisponible, réessaie dans un instant.";
  }
}

/** Complète la réponse différée d'une interaction (message « réfléchit… »). */
export async function envoyerReponse(applicationId: string, jeton: string, contenu: string) {
  const res = await fetch(`${API}/webhooks/${applicationId}/${jeton}/messages/@original`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    // Pas de mentions : une réponse contenant @everyone ne notifie personne.
    body: JSON.stringify({ content: contenu, allowed_mentions: { parse: [] } }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Discord ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** À lancer une fois : enregistre les commandes du bot sur le serveur (DISCORD_APP_ID requis). */
export async function enregistrerCommande() {
  const app = process.env.DISCORD_APP_ID;
  const serveur = process.env.DISCORD_GUILD_ID;
  const jeton = process.env.DISCORD_BOT_TOKEN;
  if (!app || !serveur || !jeton) throw new Error("DISCORD_APP_ID, DISCORD_GUILD_ID ou DISCORD_BOT_TOKEN manquant");
  const res = await fetch(`${API}/applications/${app}/guilds/${serveur}/commands`, {
    // PUT : remplace la liste, relançable sans doublon.
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bot ${jeton}` },
    body: JSON.stringify([
      {
        name: "question",
        description: "Pose une question à la mémoire de l'asso",
        options: [{ type: 3, name: "texte", description: "Ta question", required: true }],
      },
      { name: "prochains", description: "Les 3 prochains événements de l'asso" },
      { name: "obligations", description: "Obligations en retard ou à moins de 30 jours" },
      { name: "evenements", description: "Les prochains événements de l'asso" },
      { name: "echeances", description: "Les prochaines échéances administratives de l'asso" },
    ]),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Discord ${res.status}: ${(await res.text()).slice(0, 200)}`);
}
