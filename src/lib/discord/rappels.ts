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

/** Envoie les rappels du jour non encore envoyés. */
export async function envoyerRappels(maintenant = new Date()) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("evenements")
    .select("id, asso_id, titre, lieu, debut, fin, assos(nom), rappels(delai, canal, envoye_le)")
    .gt("debut", maintenant.toISOString())
    .lt("debut", new Date(maintenant.getTime() + 9 * JOUR).toISOString());
  if (error) throw new Error(`evenements: ${error.message}`);

  let envoyes = 0;
  let echecs = 0;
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
      if (e.rappels.some((r) => r.delai === delai && r.canal === canal && r.envoye_le)) continue;
      try {
        await envoyer();
        const { error } = await supabase
          .from("rappels")
          .upsert(
            { evenement_id: e.id, delai, canal, envoye_le: new Date().toISOString() },
            { onConflict: "evenement_id,delai,canal" },
          );
        if (error) throw new Error(`rappels: ${error.message}`);
        envoyes++;
      } catch (erreur) {
        console.error(erreur);
        echecs++;
      }
    }
  }
  return { envoyes, echecs, manquantes: manquantes("DISCORD_WEBHOOK_URL", "RESEND_API_KEY") };
}
