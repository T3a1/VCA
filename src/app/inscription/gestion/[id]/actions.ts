"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "@/app/(app)/evenements/donnees";

async function autoriser(id: string) {
  await requireMember();
  const evenement = await lireEvenement(id);
  if (!evenement || !(await gereEvenement(evenement))) redirect("/evenements");
  return createClient();
}

function terminer(id: string, echec: boolean): never {
  revalidatePath(`/inscription/gestion/${id}`);
  redirect(`/inscription/gestion/${id}${echec ? "?erreur=1" : ""}`);
}

export async function regler(id: string, formData: FormData) {
  const supabase = await autoriser(id);
  const capacite = Number(formData.get("capacite") || 0);
  const { error } = await supabase.from("inscription_reglages").upsert({
    evenement_id: id,
    ouvertes: formData.get("ouvertes") === "on",
    capacite: Number.isInteger(capacite) && capacite > 0 ? capacite : null,
  });
  terminer(id, !!error);
}

export async function retirer(id: string, inscriptionId: string) {
  const supabase = await autoriser(id);
  const { data, error } = await supabase
    .from("inscriptions")
    .delete()
    .eq("id", inscriptionId)
    .eq("evenement_id", id)
    .select("id");
  terminer(id, !!error || !data?.length);
}
