"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { texte } from "@/app/(app)/materiel/commun";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";

// Les droits sont appliqués par la RLS : bureau pour déposer, admin d'espace pour répondre.
function terminer(erreur: unknown) {
  if (erreur) redirect("/demandes?erreur=1");
  revalidatePath("/demandes");
}

export async function deposer(f: FormData) {
  const asso = await getAssoActive();
  const objet = texte(f, "objet", 500);
  if (!asso || !objet) return terminer(true);
  const type = String(f.get("type"));
  const { error } = await (await createClient()).from("demandes").insert({ asso_id: asso.id, type, objet });
  terminer(error);
}

export async function repondre(f: FormData) {
  const statut = f.get("statut") === "acceptee" ? "acceptee" : "refusee";
  const { data, error } = await (await createClient())
    .from("demandes")
    .update({ statut, reponse: texte(f, "reponse", 500) })
    .eq("id", String(f.get("id")))
    .select("id");
  terminer(error ?? !data?.length);
}
