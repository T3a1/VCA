import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { calculerLignes } from "@/app/(app)/calendrier/obligations/calcul";
import { echeance, obligationsPour, type TypeAsso } from "@/app/(app)/calendrier/obligations/referentiel";
import { obligationsARelancer, delaiObligation } from "@/lib/recap/obligations";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Commandes en lecture seule, sur l'asso reliée au serveur (assos.discord_guild_id). Serveur uniquement.
 * /evenements (5 prochains), /prochains (3 prochains), /echeances (échéances restantes),
 * /obligations (en retard ou sous 30 jours), /question <texte> (voir bot.ts). Déclarées dans enregistrerCommande (bot.ts).
 */

export const COMMANDES_LISTE = ["evenements", "echeances", "prochains", "obligations"] as const;
export type CommandeListe = (typeof COMMANDES_LISTE)[number];

const NOMBRE = 5;

async function evenements(assoId: string, nombre = NOMBRE) {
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

async function obligations(assoId: string, type: TypeAsso) {
  const { data, error } = await createAdminClient().from("obligations_asso").select("asso_id, titre, echeance, fait").eq("asso_id", assoId);
  if (error && !schemaAbsent(error)) throw new Error(`obligations: ${error.message}`);
  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const lignes = obligationsARelancer(calculerLignes(assoId, type, error ? [] : (data ?? []), aujourdhui));
  if (!lignes.length) return "Aucune obligation en retard ni à venir sous 30 jours.";
  return ["⚠️ Obligations à traiter", ...lignes.map((o) => `• **${o.titre}** : ${delaiObligation(o.reste)}`)].join("\n");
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
    if (!asso) return "Ce serveur n'est relié à aucune asso AssoHUB.";
    const type = asso.type as TypeAsso;
    const texte =
      commande === "evenements" ? await evenements(asso.id)
      : commande === "prochains" ? await evenements(asso.id, 3)
      : commande === "obligations" ? await obligations(asso.id, type)
      : await echeances(asso.id, type);
    return texte.slice(0, 2000);
  } catch (erreur) {
    console.error(erreur);
    return "Les informations sont indisponibles, réessaie dans un instant.";
  }
}
