import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";

type Ligne = { assoId: string; evenementId?: string | null; source: "agent" | "assistant"; action: string; contenu: object };

/** Enregistre un brouillon ou une action exécutée. Au mieux : un échec (table absente) ne gêne jamais l'utilisateur. */
export async function noter(l: Ligne, extra: { statut?: "brouillon" | "confirme"; resultat?: string; href?: string } = {}): Promise<string | null> {
  const { data, error } = await (await createClient())
    .from("agent_brouillons")
    .insert({ asso_id: l.assoId, evenement_id: l.evenementId ?? null, source: l.source, action: l.action, contenu: l.contenu, statut: extra.statut ?? "brouillon", resultat: extra.resultat ?? null, href: extra.href ?? null })
    .select("id")
    .single();
  if (error && !schemaAbsent(error)) console.error("agent_brouillons", error.message);
  return data?.id ?? null;
}

export async function cloturer(id: string | undefined, statut: "confirme" | "annule", extra: { resultat?: string; href?: string } = {}) {
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
  const { error } = await (await createClient())
    .from("agent_brouillons")
    .update({ statut, resultat: extra.resultat ?? null, href: extra.href ?? null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("statut", "brouillon");
  if (error && !schemaAbsent(error)) console.error("agent_brouillons", error.message);
}
