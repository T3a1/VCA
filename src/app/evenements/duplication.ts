import { createClient } from "@/lib/supabase/server";
import { isoVersParis } from "./dates";

const JOUR = 86_400_000;
// Table absente (migration pas encore passée) : il n'y a simplement rien à reprendre.
const absente = (code?: string) => code === "42P01" || code === "PGRST205";
const jourParis = (iso: string) => Date.parse(`${isoVersParis(iso).slice(0, 10)}T00:00:00Z`);

/** Même jour de semaine et même heure, 52 semaines plus tard (autant de fois que nécessaire pour être à venir). */
export function dateReconduite(iso: string, annees: number): string {
  const [jour, heure] = isoVersParis(iso).split("T");
  const date = new Date(Date.parse(`${jour}T00:00:00Z`) + annees * 364 * JOUR);
  return `${date.toISOString().slice(0, 10)}T${heure}`;
}

export const anneesAAjouter = (debut: string) =>
  Math.max(1, Math.ceil((Date.now() - Date.parse(debut)) / (364 * JOUR)));

export type Preparation = { actions: { libelle: string; echeance: string | null }[]; budgets: { titre: string; prevu: number }[]; depense: number };

export async function lirePreparation(evenementId: string): Promise<Preparation> {
  const supabase = await createClient();
  const [actions, budgets] = await Promise.all([
    supabase.from("evenement_actions").select("libelle, echeance").eq("evenement_id", evenementId).order("echeance"),
    supabase.from("budgets").select("id, titre, montant_prevu").eq("evenement_id", evenementId),
  ]);
  for (const { error } of [actions, budgets]) {
    if (error && !absente(error.code)) throw new Error(`duplication: ${error.message}`);
  }
  const lignes = budgets.data ?? [];
  let depense = 0;
  if (lignes.length) {
    const { data, error } = await supabase.from("depenses").select("montant").in("budget_id", lignes.map((b) => b.id));
    if (error) throw new Error(`depenses: ${error.message}`);
    depense = data.reduce((total, d) => total + Number(d.montant), 0);
  }
  return {
    actions: actions.data ?? [],
    budgets: lignes.map((b) => ({ titre: b.titre, prevu: Number(b.montant_prevu) })),
    depense,
  };
}

/** Reprend checklist (échéances décalées, sans responsable ni état) et budgets prévus, sans les dépenses. */
export async function copierPreparation(
  source: { id: string; debut: string },
  cible: { id: string; assoId: string; debut: string },
) {
  const { actions, budgets } = await lirePreparation(source.id);
  const ecart = jourParis(cible.debut) - jourParis(source.debut);
  const supabase = await createClient();
  if (actions.length) {
    const { error } = await supabase.from("evenement_actions").insert(
      actions.map((a) => ({
        evenement_id: cible.id,
        libelle: a.libelle,
        echeance: a.echeance && new Date(Date.parse(`${a.echeance}T00:00:00Z`) + ecart).toISOString().slice(0, 10),
      })),
    );
    if (error) throw new Error(`checklist: ${error.message}`);
  }
  if (budgets.length) {
    const { error } = await supabase
      .from("budgets")
      .insert(budgets.map((b) => ({ asso_id: cible.assoId, evenement_id: cible.id, titre: b.titre, montant_prevu: b.prevu })));
    if (error) throw new Error(`budgets: ${error.message}`);
  }
}
