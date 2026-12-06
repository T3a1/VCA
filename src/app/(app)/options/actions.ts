"use server";

import { lireOptions } from "@/lib/options";
import { createClient } from "@/lib/supabase/server";

/** Enregistre les options dans le profil. Silencieux si la colonne n'existe pas encore (migration pas appliquée). */
export async function enregistrerOptions(brut: string): Promise<void> {
  if (brut.length > 2000) return;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("profiles").update({ options: lireOptions(brut) }).eq("id", data.user.id);
}
