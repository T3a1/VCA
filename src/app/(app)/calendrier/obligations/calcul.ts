import { echeance, obligationsPour, type TypeAsso } from "./referentiel";

const JOUR = 86_400_000;
/** Une échéance non faite à moins de ce délai (ou dépassée) est mise en avant. */
export const PROCHE = 60;

export type SuiviObligation = { asso_id: string; titre: string; echeance: string; fait: boolean; preuve_nom?: string | null };

/** Obligations d'une asso avec reste (jours), fait et urgence, triées par échéance. Fonction pure. */
export function calculerLignes(assoId: string, type: TypeAsso, suivi: SuiviObligation[], aujourdhui: string) {
  return obligationsPour(type)
    .map((o) => {
      const date = echeance(o.mois, aujourdhui);
      const ligne = suivi.find((s) => s.asso_id === assoId && s.titre === o.titre && s.echeance === date);
      const fait = !!ligne?.fait;
      const reste = Math.round((Date.parse(date) - Date.parse(aujourdhui)) / JOUR);
      return { ...o, date, fait, reste, urgente: !fait && reste <= PROCHE, preuve: ligne?.preuve_nom ?? null };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
