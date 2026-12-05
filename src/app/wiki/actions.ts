"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { genererWiki, QuotaError } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";

const PEUT_ECRIRE = ["bureau", "ancien"];

export async function enregistrerFiche(formData: FormData) {
  const membre = await requireMember((await getAssoActive())?.id);
  if (!PEUT_ECRIRE.includes(membre.role)) redirect("/wiki");
  const id = String(formData.get("id") ?? "");
  const titre = String(formData.get("titre") ?? "").trim();
  const contenu = String(formData.get("contenu") ?? "");
  if (!id || !titre) return;

  const supabase = await createClient();
  // RLS limite l'écriture à l'asso de l'utilisateur.
  await supabase
    .from("wiki_fiches")
    .update({ titre, contenu, genere_par_ia: false, updated_by: membre.userId, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/wiki");
  redirect(`/wiki/${id}`);
}

export async function regenererWiki() {
  const membre = await requireMember((await getAssoActive())?.id);
  if (membre.role !== "bureau" || !membre.assoId) redirect("/wiki");
  try {
    await genererWiki(membre.assoId, membre.userId);
  } catch (cause) {
    console.error(cause);
    redirect(cause instanceof QuotaError ? "/wiki?erreur=quota" : "/wiki?erreur=generation");
  }
  revalidatePath("/wiki");
  redirect("/wiki");
}
