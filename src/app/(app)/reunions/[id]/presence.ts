"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Enregistre la présence du membre connecté (première entrée seulement). La RLS vérifie qu'il peut lire la réunion. */
export async function signalerPresence(reunionId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(reunionId)) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("reunion_presences")
    .upsert({ reunion_id: reunionId }, { onConflict: "reunion_id,user_id", ignoreDuplicates: true });
  if (error && error.code !== "PGRST205" && error.code !== "42P01") console.error(error.message);
  revalidatePath(`/reunions/${reunionId}`);
}
