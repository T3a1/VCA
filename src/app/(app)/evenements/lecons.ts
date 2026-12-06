import { trouverEditionsPrecedentes } from "@/lib/evenements/editions";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { nomDuBilan } from "./[id]/bilan/document";
import type { Evenement } from "./donnees";

export type Edition = { id: string; titre: string; debut: string; lieu: string | null; bilan: string | null };

/** Éditions précédentes de l'événement (même asso, titre proche, déjà passées) avec leur bilan s'il existe. Lecture sous RLS. */
export async function chargerEditions(e: Evenement): Promise<Edition[]> {
  const supabase = await createClient();
  const limite = new Date(Math.min(Date.parse(e.debut), Date.now())).toISOString();
  const { data, error } = await supabase
    .from("evenements")
    .select("id, titre, asso_id, debut, lieu")
    .eq("asso_id", e.asso_id)
    .neq("id", e.id)
    .lt("debut", limite)
    .order("debut", { ascending: false })
    .limit(60);
  if (error) {
    if (schemaAbsent(error)) return [];
    throw new Error(`evenements: ${error.message}`);
  }
  const editions = trouverEditionsPrecedentes(e, data);
  if (editions.length === 0) return [];

  const { data: docs, error: erreurDocs } = await supabase
    .from("documents")
    .select("titre, contenu")
    .eq("asso_id", e.asso_id)
    .in("titre", editions.map((p) => nomDuBilan(p.titre, p.debut)));
  if (erreurDocs && !schemaAbsent(erreurDocs)) throw new Error(`documents: ${erreurDocs.message}`);
  const bilans = new Map((docs ?? []).map((d) => [d.titre as string, d.contenu as string | null]));
  return editions.map((p) => ({ id: p.id, titre: p.titre, debut: p.debut, lieu: p.lieu, bilan: bilans.get(nomDuBilan(p.titre, p.debut)) || null }));
}
