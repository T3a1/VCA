"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { CATEGORIES } from "@/lib/notifications/categories";
import { createClient } from "@/lib/supabase/server";

export async function enregistrerPreferences(f: FormData) {
  const membre = await requireMember();
  // Case cochée = catégorie affichée ; on stocke celles qui sont masquées.
  const gardees = new Set(f.getAll("categorie").map(String));
  const masquees = CATEGORIES.map((c) => c.id).filter((id) => !gardees.has(id));
  const { error } = await (await createClient())
    .from("preferences_notification")
    .upsert({ user_id: membre.userId, masquees, updated_at: new Date().toISOString() });
  revalidatePath("/notifications/centre");
  redirect(`/notifications/preferences${error ? "?erreur=1" : "?ok=1"}`);
}
