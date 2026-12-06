import { memeNom } from "@/lib/agents";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;
const jour = (iso: string) => iso.slice(0, 10);
const plus = (j: number) => new Date(Date.now() + j * 86_400_000).toISOString();

/** Fiche de la semaine pour l'agent président : uniquement des données lues avec les droits du membre. Les tables absentes sont ignorées. */
export async function ficheAsso(supabase: Client, assoId: string, nom: string): Promise<string> {
  const aujourdhui = jour(new Date().toISOString());
  const [evt, taches, frais, subs, reunions] = await Promise.all([
    supabase.from("evenements").select("titre, debut, lieu").eq("asso_id", assoId).gte("debut", plus(-7)).lte("debut", plus(7)).order("debut").limit(10),
    supabase.from("taches").select("titre, echeance, statut").eq("asso_id", assoId).neq("statut", "fait").limit(200),
    supabase.from("notes_frais").select("id", { count: "exact", head: true }).eq("asso_id", assoId).eq("statut", "en_attente"),
    supabase.from("subventions").select("titre, echeance_compte_rendu").eq("asso_id", assoId).eq("statut", "acceptee").not("echeance_compte_rendu", "is", null).lte("echeance_compte_rendu", jour(plus(14))).limit(5),
    supabase.from("reunions").select("titre, debut").eq("asso_id", assoId).gte("debut", plus(-7)).lte("debut", plus(7)).order("debut").limit(8),
  ]);
  const ouvertes = taches.data ?? [];
  const enRetard = ouvertes.filter((t) => t.echeance && String(t.echeance) < aujourdhui);
  const lignes = [
    `Association : ${nom}`,
    `Date du jour : ${aujourdhui}`,
    `Événements (7 jours avant et après) :\n${(evt.data ?? []).map((e) => `- ${jour(e.debut)} : ${e.titre}${e.lieu ? ` (${e.lieu})` : ""}`).join("\n") || "- aucun"}`,
    `Réunions (7 jours avant et après) :\n${(reunions.data ?? []).map((r) => `- ${jour(r.debut)} : ${r.titre}`).join("\n") || "- aucune"}`,
    `Tâches ouvertes : ${ouvertes.length}, dont ${enRetard.length} en retard${enRetard.length ? ` :\n${enRetard.slice(0, 8).map((t) => `- ${t.titre} (échéance ${t.echeance})`).join("\n")}` : ""}`,
    frais.error && schemaAbsent(frais.error) ? null : `Notes de frais en attente de validation : ${frais.count ?? 0}`,
    subs.error ? null : `Comptes rendus de subvention à remettre sous 14 jours :\n${(subs.data ?? []).map((s) => `- ${s.titre} (${s.echeance_compte_rendu})`).join("\n") || "- aucun"}`,
  ];
  return lignes.filter(Boolean).join("\n\n");
}

/** Postes occupés ou ayant été occupés dans l'asso (liste proposée dans l'interface). */
export async function postesDeLAsso(supabase: Client, assoId: string): Promise<string[]> {
  const { data } = await supabase.from("mandats").select("poste").eq("asso_id", assoId);
  return [...new Set((data ?? []).map((m) => String(m.poste).trim()).filter(Boolean))].sort();
}

/** Fiche de passation d'un poste : mandat, tâches restantes de la personne, événements à venir. Null si le poste n'existe pas dans l'asso. */
export async function fichePoste(supabase: Client, assoId: string, nom: string, poste: string): Promise<string | null> {
  const { data: mandats } = await supabase.from("mandats").select("poste, personne, debut, fin").eq("asso_id", assoId).eq("poste", poste).order("debut", { ascending: false }).limit(3);
  if (!mandats?.length) return null;
  const actuel = mandats[0];
  const [taches, evt] = await Promise.all([
    supabase.from("taches").select("titre, echeance, profiles!responsable_id(nom)").eq("asso_id", assoId).neq("statut", "fait").limit(200),
    supabase.from("evenements").select("titre, debut").eq("asso_id", assoId).gte("debut", plus(0)).lte("debut", plus(60)).order("debut").limit(8),
  ]);
  const siennes = (taches.data ?? []).filter((t) => memeNom(actuel.personne, ([t.profiles].flat()[0] as { nom?: string } | null)?.nom ?? ""));
  return [
    `Association : ${nom}`,
    `Date du jour : ${jour(new Date().toISOString())}`,
    `Poste : ${poste}`,
    `Titulaire actuel : ${actuel.personne} (depuis le ${actuel.debut}${actuel.fin ? `, jusqu'au ${actuel.fin}` : ""})`,
    mandats.length > 1 ? `Précédents titulaires : ${mandats.slice(1).map((m) => m.personne).join(", ")}` : null,
    `Tâches ouvertes du titulaire (${siennes.length}) :\n${siennes.slice(0, 15).map((t) => `- ${t.titre}${t.echeance ? ` (échéance ${t.echeance})` : ""}`).join("\n") || "- aucune"}`,
    `Événements des 60 prochains jours :\n${(evt.data ?? []).map((e) => `- ${jour(e.debut)} : ${e.titre}`).join("\n") || "- aucun"}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
