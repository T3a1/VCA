/** Rappels J-7 / J-1 (serveur uniquement, lancés par le cron quotidien). */

import { formaterPeriode } from "@/app/evenements/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import { envoyerWebhook, manquantes } from "./index";

const DELAIS = { 7: "J-7", 1: "J-1" } as const;
const JOUR = 86_400_000;

type Evenement = {
  id: string;
  asso_id: string;
  titre: string;
  lieu: string | null;
  debut: string;
  fin: string;
  assos: { nom: string } | null;
  rappels: { delai: string; canal: string; envoye_le: string | null }[];
};

const jourParis = (d: Date) => Date.parse(d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }));

async function envoyerEmails(destinataires: string[], sujet: string, texte: string) {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) throw new Error("RESEND_API_KEY manquante");
  const from = process.env.RESEND_FROM || "Passation <onboarding@resend.dev>";
  // Un email par personne : les adresses ne sont pas partagées. 100 max par lot.
  for (let i = 0; i < destinataires.length; i += 100) {
    const reponse = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
      body: JSON.stringify(
        destinataires.slice(i, i + 100).map((to) => ({ from, to: [to], subject: sujet, text: texte })),
      ),
      signal: AbortSignal.timeout(10_000),
    });
    if (!reponse.ok) throw new Error(`Resend ${reponse.status}: ${(await reponse.text()).slice(0, 200)}`);
  }
}

async function emailsDeLAsso(assoId: string): Promise<string[]> {
  const { data, error } = await createAdminClient()
    .from("membres")
    .select("profiles(email)")
    .eq("asso_id", assoId);
  if (error) throw new Error(`membres: ${error.message}`);
  const lignes = data as unknown as { profiles: { email: string | null } | null }[];
  return [...new Set(lignes.flatMap((m) => m.profiles?.email ?? []))];
}

export type Ligne = {
  evenement: string;
  delai: string;
  canal: string;
  statut: "envoyé" | "déjà envoyé" | "à envoyer" | "échec";
  erreur?: string;
};

/** Envoie les rappels du jour non encore envoyés. En simulation, rien n'est envoyé ni écrit. */
export async function envoyerRappels(maintenant = new Date(), { simulation = false } = {}) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("evenements")
    .select("id, asso_id, titre, lieu, debut, fin, assos(nom), rappels(delai, canal, envoye_le)")
    .gt("debut", maintenant.toISOString())
    .lt("debut", new Date(maintenant.getTime() + 9 * JOUR).toISOString());
  if (error) throw new Error(`evenements: ${error.message}`);

  const journal: Ligne[] = [];
  for (const e of data as unknown as Evenement[]) {
    const jours = (jourParis(new Date(e.debut)) - jourParis(maintenant)) / JOUR;
    if (jours !== 7 && jours !== 1) continue;
    const delai = DELAIS[jours];
    const titre = `${delai} : ${e.titre}${e.assos ? ` — ${e.assos.nom}` : ""}`;
    const texte = [formaterPeriode(e.debut, e.fin), e.lieu && `Lieu : ${e.lieu}`].filter(Boolean).join("\n");

    const canaux = {
      discord: () => envoyerWebhook(`⏰ **${titre}**\n${texte}`),
      email: async () => envoyerEmails(await emailsDeLAsso(e.asso_id), `Rappel ${titre}`, texte),
    };
    for (const [canal, envoyer] of Object.entries(canaux)) {
      const ligne = { evenement: e.titre, delai, canal };
      if (e.rappels.some((r) => r.delai === delai && r.canal === canal && r.envoye_le)) {
        journal.push({ ...ligne, statut: "déjà envoyé" });
      } else if (simulation) {
        journal.push({ ...ligne, statut: "à envoyer" });
      } else {
        try {
          const parti = await envoyerUneFois({ evenement_id: e.id, delai, canal }, envoyer);
          journal.push({ ...ligne, statut: parti ? "envoyé" : "déjà envoyé" });
        } catch (erreur) {
          console.error(erreur);
          journal.push({ ...ligne, statut: "échec", erreur: erreur instanceof Error ? erreur.message : "inconnue" });
        }
      }
    }
  }
  const compter = (statut: Ligne["statut"]) => journal.filter((l) => l.statut === statut).length;
  return {
    simulation,
    envoyes: compter("envoyé"),
    echecs: compter("échec"),
    manquantes: manquantes("DISCORD_WEBHOOK_URL", "RESEND_API_KEY"),
    journal,
  };
}

/**
 * Réserve le rappel avant de l'envoyer : de deux exécutions simultanées, une seule gagne.
 * Un échec d'envoi libère la réservation pour le passage suivant.
 */
async function envoyerUneFois(
  cle: { evenement_id: string; delai: string; canal: string },
  envoyer: () => Promise<unknown>,
): Promise<boolean> {
  const table = () => createAdminClient().from("rappels");
  const creation = await table().upsert(cle, { onConflict: "evenement_id,delai,canal", ignoreDuplicates: true });
  if (creation.error) throw new Error(`rappels: ${creation.error.message}`);
  const reservation = await table()
    .update({ envoye_le: new Date().toISOString() })
    .match(cle)
    .is("envoye_le", null)
    .select("id");
  if (reservation.error) throw new Error(`rappels: ${reservation.error.message}`);
  if (reservation.data.length === 0) return false;
  try {
    await envoyer();
    return true;
  } catch (erreur) {
    const liberation = await table().update({ envoye_le: null }).match(cle);
    if (liberation.error) console.error(`rappels: ${liberation.error.message}`);
    throw erreur;
  }
}

/** Derniers rappels partis, du plus récent au plus ancien. */
export async function journalDesEnvois(limite = 50) {
  const { data, error } = await createAdminClient()
    .from("rappels")
    .select("delai, canal, envoye_le, evenements(titre, debut)")
    .not("envoye_le", "is", null)
    .order("envoye_le", { ascending: false })
    .limit(limite);
  if (error) throw new Error(`rappels: ${error.message}`);
  return data;
}
