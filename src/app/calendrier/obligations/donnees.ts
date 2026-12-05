import type { CurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { echeance, obligationsPour, type TypeAsso } from "./referentiel";

const JOUR = 86_400_000;
/** Une échéance non faite à moins de ce délai (ou dépassée) est mise en avant. */
const PROCHE = 60;

/** Obligations de l'année par asso, triées par échéance. */
export async function chargerObligations(membre: CurrentMember) {
  const supabase = await createClient();
  let requete = supabase.from("assos").select("id, nom, type").eq("espace_id", membre.espaceId);
  if (membre.role !== "admin_espace") requete = requete.eq("id", membre.assoId!);
  const { data: assos, error } = await requete.order("nom");
  if (error) throw new Error(`assos: ${error.message}`);

  const ids = assos.map((a) => a.id);
  const lire = (colonnes: string) => supabase.from("obligations_asso").select(colonnes).in("asso_id", ids);
  let reponse = await lire("asso_id, titre, echeance, fait, preuve_nom");
  // Colonne absente tant que la migration des preuves n'est pas appliquée : page sans preuves.
  const preuves = reponse.error?.code !== "42703";
  if (!preuves) reponse = await lire("asso_id, titre, echeance, fait");
  if (reponse.error) throw new Error(`obligations: ${reponse.error.message}`);
  const suivi = reponse.data as unknown as { asso_id: string; titre: string; echeance: string; fait: boolean; preuve_nom?: string | null }[];

  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  return assos.map((asso) => ({
    ...asso,
    preuves,
    lignes: obligationsPour(asso.type as TypeAsso)
      .map((o) => {
        const date = echeance(o.mois, aujourdhui);
        const ligne = suivi.find((s) => s.asso_id === asso.id && s.titre === o.titre && s.echeance === date);
        const fait = !!ligne?.fait;
        const reste = Math.round((Date.parse(date) - Date.parse(aujourdhui)) / JOUR);
        return { ...o, date, fait, reste, urgente: !fait && reste <= PROCHE, preuve: ligne?.preuve_nom ?? null };
      })
      .sort((a, b) => a.date.localeCompare(b.date)),
  }));
}

export const delai = (reste: number) =>
  reste < 0 ? `en retard de ${-reste} j` : reste === 0 ? "aujourd’hui" : `dans ${reste} j`;

export const dateFr = (jour: string) => new Date(jour).toLocaleDateString("fr-FR", { timeZone: "UTC" });
