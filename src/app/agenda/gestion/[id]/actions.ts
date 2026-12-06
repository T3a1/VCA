"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "@/app/(app)/evenements/donnees";

export async function publier(id: string, public_: boolean) {
  await requireMember();
  const evenement = await lireEvenement(id);
  if (!evenement || !(await gereEvenement(evenement))) redirect("/evenements");
  const table = (await createClient()).from("evenement_publics");
  const { error } = public_ ? await table.upsert({ evenement_id: id }) : await table.delete().eq("evenement_id", id);
  revalidatePath(`/agenda/gestion/${id}`);
  redirect(`/agenda/gestion/${id}${error ? "?erreur=1" : ""}`);
}
