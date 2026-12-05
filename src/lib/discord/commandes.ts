import { formaterPeriode } from "@/app/evenements/dates";
import { echeance, obligationsPour, type TypeAsso } from "@/app/calendrier/obligations/referentiel";
import { createAdminClient } from "@/lib/supabase/admin";

/** Commandes /evenements et /echeances : lecture de l'asso reliée au serveur. Serveur uniquement. */

export const COMMANDES_LISTE = ["evenements", "echeances"] as const;
export type CommandeListe = (typeof COMMANDES_LISTE)[number];

const NOMBRE = 5;

async function evenements(assoId: string) {
  const { data, error } = await createAdminClient()
    .from("evenements")
    .select("titre, debut, fin, lieu")
    .eq("asso_id", assoId)
    .gte("fin", new Date().toISOString())
    .order("debut")
    .limit(NOMBRE);
  if (error) throw new Error(`evenements: ${error.message}`);
  if (!data.length) return "Aucun événement à venir.";
  return ["📅 Prochains événements", ...data.map((e) => `• **${e.titre}** : ${formaterPeriode(e.debut, e.fin)}${e.lieu ? ` (${e.lieu})` : ""}`)].join("\n");
}

async function echeances(assoId: string, type: TypeAsso) {
  const { data, error } = await createAdminClient().from("obligations_asso").select("titre, echeance").eq("asso_id", assoId).eq("fait", true);
  if (error) throw new Error(`obligations: ${error.message}`);
  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const restantes = obligationsPour(type)
    .map((o) => ({ titre: o.titre, date: echeance(o.mois, aujourdhui) }))
    .filter((o) => !data.some((f) => f.titre === o.titre && f.echeance === o.date))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, NOMBRE);
  if (!restantes.length) return "Toutes les échéances de l'année sont faites.";
  return [
    "⏰ Prochaines échéances",
    ...restantes.map((o) => `• **${o.titre}** : ${o.date.split("-").reverse().join("/")}${o.date < aujourdhui ? " (en retard)" : ""}`),
  ].join("\n");
}

export async function repondreListe(guildId: string | undefined, commande: CommandeListe): Promise<string> {
  if (!guildId) return "Cette commande fonctionne uniquement sur un serveur.";
  try {
    const { data: asso, error } = await createAdminClient().from("assos").select("id, type").eq("discord_guild_id", guildId).maybeSingle();
    if (error) throw new Error(`assos: ${error.message}`);
    if (!asso) return "Ce serveur n'est relié à aucune asso Passation.";
    const texte = commande === "evenements" ? await evenements(asso.id) : await echeances(asso.id, asso.type as TypeAsso);
    return texte.slice(0, 2000);
  } catch (erreur) {
    console.error(erreur);
    return "Les informations sont indisponibles, réessaie dans un instant.";
  }
}
