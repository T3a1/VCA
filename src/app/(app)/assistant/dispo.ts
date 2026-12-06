import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";

/** Vrai si l'historique des conversations existe en base (migration appliquée) : sinon on masque la fonctionnalité. */
export async function historiqueDispo(): Promise<boolean> {
  const { error } = await (await createClient()).from("assistant_conversations").select("id", { head: true }).limit(1);
  return !schemaAbsent(error);
}
