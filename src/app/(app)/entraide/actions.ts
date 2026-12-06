"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { contexte, texte } from "@/app/(app)/materiel/commun";
import { createClient } from "@/lib/supabase/server";

function terminer(erreur: unknown) {
  if (erreur) redirect("/entraide?erreur=1");
  revalidatePath("/entraide");
}

export async function publier(f: FormData) {
  const { asso, ecrit } = await contexte();
  const titre = texte(f, "titre");
  const contact = texte(f, "contact");
  if (!ecrit || !titre || !contact) return terminer(true);
  const type = f.get("type") === "demande" ? "demande" : "offre";
  const { error } = await (await createClient()).from("entraides").insert({ asso_id: asso.id, type, titre, contact });
  terminer(error);
}

export async function retirer(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) return terminer(true);
  const { error } = await (await createClient()).from("entraides").delete().eq("id", String(f.get("id"))).eq("asso_id", asso.id);
  terminer(error);
}
