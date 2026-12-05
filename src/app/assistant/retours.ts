"use server";

import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createAdminClient } from "@/lib/supabase/admin";

/** Enregistre une question posée à l'assistant (pour la liste des questions sans réponse). Au mieux : renvoie null si la table n'existe pas encore. */
export async function enregistrerQuestion(question: string, reponse: string, trouve: boolean): Promise<string | null> {
  try {
    const m = await requireMember((await getAssoActive())?.id);
    if (!m.assoId) return null;
    const { data, error } = await createAdminClient()
      .from("assistant_retours")
      .insert({ asso_id: m.assoId, user_id: m.userId, question: question.slice(0, 1000), reponse: reponse.slice(0, 4000), trouve })
      .select("id")
      .single();
    return error ? null : data.id;
  } catch {
    return null;
  }
}

/** Retour utile / inutile de l'utilisateur sur sa propre question. */
export async function donnerRetour(id: string, utile: boolean): Promise<boolean> {
  try {
    const m = await requireMember((await getAssoActive())?.id);
    const { error } = await createAdminClient().from("assistant_retours").update({ utile }).eq("id", id).eq("user_id", m.userId);
    return !error;
  } catch {
    return false;
  }
}
