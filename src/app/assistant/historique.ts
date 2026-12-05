"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";

export type EchangeSauve = {
  question: string;
  reponse?: { answer: string; sources: { documentId: string; title: string; excerpt: string }[] };
};

async function contexte() {
  const m = await requireMember((await getAssoActive())?.id);
  return m.assoId ? { assoId: m.assoId, userId: m.userId, supabase: await createClient() } : null;
}

/** Crée ou met à jour la conversation du membre (RLS : uniquement la sienne). Renvoie son id, ou null si indisponible. */
export async function sauvegarderConversation(id: string | null, echanges: EchangeSauve[]): Promise<string | null> {
  try {
    const c = await contexte();
    const termines = echanges.filter((e) => e.reponse?.answer).slice(-30);
    if (!c || termines.length === 0) return id;
    const titre = termines[0].question.slice(0, 80);
    const champs = { titre, echanges: termines, updated_at: new Date().toISOString() };
    if (id) {
      const { error } = await c.supabase.from("assistant_conversations").update(champs).eq("id", id);
      return error ? null : id;
    }
    const { data, error } = await c.supabase
      .from("assistant_conversations")
      .insert({ asso_id: c.assoId, user_id: c.userId, ...champs })
      .select("id")
      .single();
    return error ? null : data.id;
  } catch {
    return id;
  }
}

export async function supprimerConversation(id: string) {
  const c = await contexte();
  if (!c) return;
  await c.supabase.from("assistant_conversations").delete().eq("id", id);
  revalidatePath("/assistant/historique");
}
