"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";

export type EchangeSauve = {
  question: string;
  reponse?: { answer: string; sources: { documentId: string; title: string; excerpt: string }[] };
};

const MAX_ECHANGES = 30;

async function contexte() {
  const m = await requireMember((await getAssoActive())?.id);
  return m.assoId ? { assoId: m.assoId, userId: m.userId, supabase: await createClient() } : null;
}

/**
 * Crée ou met à jour la conversation du membre (RLS : uniquement la sienne).
 * `disponible` vaut false quand l'historique n'existe pas encore en base : le client arrête alors d'essayer.
 */
export async function sauvegarderConversation(
  id: string | null,
  echanges: EchangeSauve[],
): Promise<{ id: string | null; disponible: boolean }> {
  try {
    const c = await contexte();
    const termines = echanges.filter((e) => e.reponse?.answer).slice(-MAX_ECHANGES);
    if (!c || termines.length === 0) return { id, disponible: true };
    const champs = { titre: termines[0].question.slice(0, 80) || "Conversation", echanges: termines, updated_at: new Date().toISOString() };
    if (id) {
      const { error } = await c.supabase.from("assistant_conversations").update(champs).eq("id", id);
      return { id: error ? null : id, disponible: !schemaAbsent(error) };
    }
    const { data, error } = await c.supabase
      .from("assistant_conversations")
      .insert({ asso_id: c.assoId, user_id: c.userId, ...champs })
      .select("id")
      .single();
    return { id: error ? null : data.id, disponible: !schemaAbsent(error) };
  } catch {
    return { id, disponible: true };
  }
}

export async function supprimerConversation(id: string) {
  const c = await contexte();
  if (!c) return;
  await c.supabase.from("assistant_conversations").delete().eq("id", id).eq("user_id", c.userId);
  revalidatePath("/assistant/historique");
}
