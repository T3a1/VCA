import { chargerObligations } from "@/app/(app)/calendrier/obligations/donnees";
import { somme } from "@/app/(app)/tresorerie/montants";
import type { CurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Chiffres, échéances et activité de l'asso active. La RLS décide de ce qui est lisible ; une table
 * absente (migration non appliquée) donne une liste vide plutôt qu'une page en erreur.
 */
export async function chargerTableau(membre: CurrentMember, assoId: string) {
  const supabase = await createClient();
  const dirige = membre.role === "bureau" || membre.role === "ancien";
  const maintenant = new Date().toISOString();

  const [documents, evenements, obligations, acces, membres, budgets, depenses, journal] = await Promise.all([
    supabase
      .from("documents")
      .select("id, titre, created_at", { count: "exact" })
      .eq("asso_id", assoId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("evenements")
      .select("id, titre, debut, lieu", { count: "exact" })
      .eq("asso_id", assoId)
      .gt("fin", maintenant)
      .order("debut")
      .limit(4),
    chargerObligations(membre).catch(() => []),
    dirige ? supabase.from("acces").select("detenteur_id, transfere_a").eq("asso_id", assoId) : null,
    dirige ? supabase.from("membres").select("user_id").eq("asso_id", assoId).eq("role", "bureau") : null,
    dirige ? supabase.from("budgets").select("montant_prevu").eq("asso_id", assoId) : null,
    dirige ? supabase.from("depenses").select("montant").eq("asso_id", assoId) : null,
    membre.role === "bureau"
      ? supabase
          .from("journal")
          .select("id, action, objet, created_at")
          .eq("asso_id", assoId)
          .order("created_at", { ascending: false })
          .limit(5)
      : null,
  ]);

  const bureau = new Set(membres?.data?.map((m) => m.user_id));
  const prevu = somme((budgets?.data ?? []).map((b) => b.montant_prevu));
  const depense = somme((depenses?.data ?? []).map((d) => d.montant));

  return {
    documents: documents.count ?? 0,
    aVenir: evenements.count ?? 0,
    evenements: evenements.data ?? [],
    urgentes: obligations.find((a) => a.id === assoId)?.lignes.filter((l) => l.urgente) ?? [],
    // null : le rôle n'y a pas accès, ou rien n'est encore saisi.
    orphelins: acces?.data ? acces.data.filter((a) => !bureau.has(a.transfere_a ?? a.detenteur_id)).length : null,
    tresorerie: prevu || depense ? { prevu, depense, solde: somme([prevu, -depense]) } : null,
    // Journal complet pour le bureau ; sinon les derniers documents lisibles.
    activite: journal?.data?.length
      ? journal.data.map((j) => ({ id: j.id as string, type: j.action as string, objet: j.objet as string, date: j.created_at as string }))
      : (documents.data ?? []).map((d) => ({ id: d.id as string, type: "depot", objet: d.titre as string, date: d.created_at as string })),
  };
}
