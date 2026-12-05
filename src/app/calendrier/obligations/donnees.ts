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

  const { data: suivi, error: erreurSuivi } = await supabase
    .from("obligations_asso")
    .select("asso_id, titre, echeance, fait")
    .in("asso_id", assos.map((a) => a.id));
  if (erreurSuivi) throw new Error(`obligations: ${erreurSuivi.message}`);

  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  return assos.map((asso) => ({
    ...asso,
    lignes: obligationsPour(asso.type as TypeAsso)
      .map((o) => {
        const date = echeance(o.mois, aujourdhui);
        const fait = suivi.some((s) => s.asso_id === asso.id && s.titre === o.titre && s.echeance === date && s.fait);
        const reste = Math.round((Date.parse(date) - Date.parse(aujourdhui)) / JOUR);
        return { ...o, date, fait, reste, urgente: !fait && reste <= PROCHE };
      })
      .sort((a, b) => a.date.localeCompare(b.date)),
  }));
}

export const delai = (reste: number) =>
  reste < 0 ? `en retard de ${-reste} j` : reste === 0 ? "aujourd’hui" : `dans ${reste} j`;

export const dateFr = (jour: string) => new Date(jour).toLocaleDateString("fr-FR", { timeZone: "UTC" });
