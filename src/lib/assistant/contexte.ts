import { chargerObligations } from "@/app/(app)/calendrier/obligations/donnees";
import type { CurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { schemaAbsent } from "@/lib/supabase/absent";
import type { ContexteAsso } from "./suggestions";

/** Lit le contenu réel de l'asso pour adapter les questions suggérées ; tout échec donne un contexte vide. */
export async function chargerContexte(membre: CurrentMember): Promise<ContexteAsso> {
  const vide: ContexteAsso = { role: membre.role, poste: membre.poste, obligationsEnRetard: [], postesAnciens: [], dernierEvenement: null, evenementAVenir: false };
  if (!membre.assoId) return vide;
  const supabase = await createClient();
  const maintenant = new Date().toISOString();
  const jour = maintenant.slice(0, 10);
  try {
    const [obligations, mandats, passe, avenir] = await Promise.all([
      chargerObligations(membre).catch(() => []),
      supabase.from("mandats").select("poste").eq("asso_id", membre.assoId).lt("fin", jour).limit(20),
      supabase.from("evenements").select("titre").eq("asso_id", membre.assoId).lt("fin", maintenant).order("fin", { ascending: false }).limit(1),
      supabase.from("evenements").select("id", { count: "exact", head: true }).eq("asso_id", membre.assoId).gt("fin", maintenant),
    ]);
    const ok = <T,>(r: { data: T | null; error: { code?: string } | null }) => (r.error && !schemaAbsent(r.error) ? null : r.data);
    return {
      ...vide,
      obligationsEnRetard: obligations.filter((a) => a.id === membre.assoId).flatMap((a) => a.lignes.filter((l) => !l.fait && l.reste < 0).map((l) => l.titre)),
      postesAnciens: [...new Set((ok(mandats) ?? []).map((m) => m.poste as string))],
      dernierEvenement: ok(passe)?.[0]?.titre ?? null,
      evenementAVenir: (avenir.count ?? 0) > 0,
    };
  } catch {
    return vide;
  }
}
