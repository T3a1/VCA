"use server";

import { createClient } from "@/lib/supabase/server";
import { contexte, terminer, texte } from "./commun";

export async function publierContact(f: FormData) {
  const { asso, userId } = await contexte();
  const contact = texte(f, "contact");
  const supabase = await createClient();
  const { error } = contact
    ? await supabase.from("contacts_anciens").upsert({ user_id: userId, asso_id: asso.id, contact, message: texte(f, "message", 300) })
    : await supabase.from("contacts_anciens").delete().eq("user_id", userId).eq("asso_id", asso.id);
  terminer(error);
}
