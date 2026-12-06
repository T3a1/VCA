"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { texte } from "@/app/(app)/materiel/commun";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";

// Seul l'admin d'espace peut écrire (RLS).
function terminer(erreur: unknown) {
  if (erreur) redirect("/annonces?erreur=1");
  revalidatePath("/annonces");
}

export async function publier(f: FormData) {
  const asso = await getAssoActive();
  const titre = texte(f, "titre");
  const message = texte(f, "message", 2000);
  if (!asso || !titre || !message) return terminer(true);
  const { error } = await (await createClient()).from("annonces").insert({ espace_id: asso.espace_id, titre, message });
  terminer(error);
}

export async function retirer(f: FormData) {
  const { data, error } = await (await createClient()).from("annonces").delete().eq("id", String(f.get("id"))).select("id");
  terminer(error ?? !data?.length);
}
