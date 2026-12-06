"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { envoyerWebhook, masquerWebhook, webhookAsso, webhookValide } from "@/lib/discord";
import { createClient } from "@/lib/supabase/server";

export type Retour = { erreur?: string; message?: string };

const REFUS = "Seuls le bureau de l'asso et l'admin de l'espace modifient les paramètres.";

async function gestionnaire(assoId: string) {
  if (!assoId) return null;
  const moi = await requireMember(assoId);
  return moi.role === "bureau" || moi.role === "admin_espace" ? moi : null;
}

const champ = (formData: FormData, nom: string) => String(formData.get(nom) ?? "").trim();

export async function enregistrerParametres(_etat: Retour, formData: FormData): Promise<Retour> {
  const assoId = champ(formData, "asso_id");
  if (!(await gestionnaire(assoId))) return { erreur: REFUS };

  const description = champ(formData, "description");
  const logo = champ(formData, "logo_url");
  const webhook = champ(formData, "webhook");
  const retirer = formData.get("retirer_webhook") === "on";

  if (description.length > 500) return { erreur: "La description fait 500 caractères au maximum." };
  if (logo) {
    let url: URL | null = null;
    try {
      url = new URL(logo);
    } catch {}
    if (!url || url.protocol !== "https:" || logo.length > 500) {
      return { erreur: "Le logo doit être une adresse https:// valide (500 caractères au maximum)." };
    }
  }
  if (webhook && !webhookValide(webhook)) {
    return { erreur: "Ce n'est pas un webhook Discord : l'adresse ressemble à https://discord.com/api/webhooks/…" };
  }

  const modifs: Record<string, string | null> = { description: description || null, logo_url: logo || null };
  if (webhook) modifs.discord_webhook_url = webhook;
  else if (retirer) modifs.discord_webhook_url = null;

  const supabase = await createClient();
  const { data, error } = await supabase.from("assos").update(modifs).eq("id", assoId).select("id");
  if (error || data.length === 0) {
    if (error) console.error(`assos: ${error.message}`);
    return { erreur: "L'enregistrement a échoué : réessaie dans un instant." };
  }
  revalidatePath("/espaces", "layout");
  return { message: "Paramètres enregistrés." };
}

/** Poste un message de test. L'URL du webhook n'apparaît jamais dans le retour (ni dans les erreurs). */
export async function testerWebhook(_etat: Retour, formData: FormData): Promise<Retour> {
  const assoId = champ(formData, "asso_id");
  if (!(await gestionnaire(assoId))) return { erreur: REFUS };

  const webhook = await webhookAsso(assoId);
  if (!webhook && !process.env.DISCORD_WEBHOOK_URL) {
    return { erreur: "Aucun webhook enregistré : colle-en un ci-dessus, enregistre, puis relance le test." };
  }
  const secret = webhook ?? process.env.DISCORD_WEBHOOK_URL ?? "";
  try {
    await envoyerWebhook("✅ Test AssoHUB : ce salon recevra les annonces de ton asso.", webhook);
  } catch (e) {
    // Le message vient de Discord ou du réseau : on retire tout ce qui ressemble au webhook.
    const brut = e instanceof Error ? e.message : "erreur inconnue";
    const propre = brut.split(secret).join("[webhook]").replace(/https?:\/\/\S+/g, "[adresse]").slice(0, 160);
    console.error(`webhook test: ${propre}`);
    return { erreur: `Discord a refusé le message (${propre}). Vérifie que le webhook existe encore.` };
  }
  return { message: `Message de test posté via ${webhook ? masquerWebhook(webhook) : "le webhook par défaut de la plateforme"}.` };
}
