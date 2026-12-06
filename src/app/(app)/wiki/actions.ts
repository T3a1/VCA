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

/** Remet une ancienne version de la fiche (la version actuelle est archivée par le trigger). */
export async function restaurerVersion(versionId: string) {
  const membre = await requireMember((await getAssoActive())?.id);
  if (!PEUT_ECRIRE.includes(membre.role)) redirect("/wiki");
  const supabase = await createClient();
  const { data: v } = await supabase.from("wiki_versions").select("fiche_id, titre, contenu").eq("id", versionId).maybeSingle();
  if (!v) redirect("/wiki");
  await supabase
    .from("wiki_fiches")
    .update({ titre: v.titre, contenu: v.contenu, genere_par_ia: false, updated_by: membre.userId, updated_at: new Date().toISOString() })
    .eq("id", v.fiche_id);
  revalidatePath("/wiki");
  redirect(`/wiki/${v.fiche_id}`);
}

const CATEGORIES_VALIDES = ["procedure", "contact", "partenaire", "decision"];

/** Crée une fiche rédigée à la main (bureau et anciens). */
export async function creerFiche(formData: FormData) {
  const membre = await requireMember((await getAssoActive())?.id);
  if (!PEUT_ECRIRE.includes(membre.role) || !membre.assoId) redirect("/wiki");
  const titre = String(formData.get("titre") ?? "").trim().slice(0, 200);
  const contenu = String(formData.get("contenu") ?? "");
  const categorie = String(formData.get("categorie") ?? "");
  if (!titre || !CATEGORIES_VALIDES.includes(categorie)) redirect("/wiki/nouvelle");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wiki_fiches")
    .insert({ asso_id: membre.assoId, categorie, titre, contenu, genere_par_ia: false, updated_by: membre.userId })
    .select("id")
    .single();
  if (error || !data) redirect("/wiki/nouvelle?erreur=1");
  revalidatePath("/wiki");
  redirect(`/wiki/${data.id}`);
}
