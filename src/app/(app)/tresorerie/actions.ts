"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cheminDeLAsso } from "@/lib/cloud/fichiers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "./acces";
import { lireMontant } from "./montants";

const FORMATS: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };
const TAILLE_MAX = 4 * 1024 * 1024;

const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim().slice(0, 200);

function echec(code: "champs" | "fichier" | "droits"): never {
  redirect(`/tresorerie?erreur=${code}`);
}

function terminer(): never {
  revalidatePath("/tresorerie");
  redirect("/tresorerie");
}

async function bureau() {
  const { asso, ecrit } = await contexte();
  if (!ecrit) echec("droits");
  return { asso, supabase: await createClient() };
}

export async function ajouterBudget(f: FormData) {
  const { asso, supabase } = await bureau();
  const titre = texte(f, "titre");
  const montant = lireMontant(texte(f, "montant"));
  if (!titre || montant === null) echec("champs");
  const { error } = await supabase
    .from("budgets")
    .insert({ asso_id: asso.id, titre, montant_prevu: montant, evenement_id: texte(f, "evenement") || null });
  if (error) echec("champs");
  terminer();
}

export async function ajouterDepense(f: FormData) {
  const { asso, supabase } = await bureau();
  const libelle = texte(f, "libelle");
  const montant = lireMontant(texte(f, "montant"));
  if (!libelle || !montant) echec("champs");

  const saisi = f.get("justificatif");
  const fichier = saisi instanceof File && saisi.size > 0 ? saisi : null;
  const extension = fichier?.name.split(".").pop()?.toLowerCase() ?? "";
  if (fichier && (fichier.size > TAILLE_MAX || !Object.hasOwn(FORMATS, extension))) echec("fichier");

  const id = crypto.randomUUID();
  const chemin = fichier ? `${asso.id}/justificatifs/${id}.${extension}` : null;
  // La ligne d'abord (RLS), le fichier ensuite : rien n'est stocké sans droit d'écriture.
  const { error } = await supabase.from("depenses").insert({
    id,
    asso_id: asso.id,
    budget_id: texte(f, "budget") || null,
    libelle,
    montant,
    ...(texte(f, "date") ? { date_depense: texte(f, "date") } : {}),
    justificatif_path: chemin,
    justificatif_nom: fichier?.name.slice(0, 120) ?? null,
  });
  if (error) echec("champs");

  if (fichier && chemin) {
    const envoi = await createAdminClient().storage.from("docs").upload(chemin, fichier, { contentType: FORMATS[extension] });
    if (envoi.error) {
      console.error(envoi.error);
      await supabase.from("depenses").delete().eq("id", id);
      echec("fichier");
    }
  }
  terminer();
}

export async function supprimerDepense(f: FormData) {
  const { asso, supabase } = await bureau();
  const { data, error } = await supabase
    .from("depenses")
    .delete()
    .eq("id", texte(f, "depense"))
    .eq("asso_id", asso.id)
    .select("justificatif_path");
  if (error || !data.length) echec("droits");
  const chemin = data[0].justificatif_path;
  if (chemin && cheminDeLAsso(chemin, asso.id)) {
    const retrait = await createAdminClient().storage.from("docs").remove([chemin]);
    if (retrait.error) console.error(retrait.error);
  }
  terminer();
}

export async function voirJustificatif(f: FormData) {
  const { asso, lit } = await contexte();
  if (!lit) echec("droits");
  // La RLS décide : sans droit de lecture, aucune ligne.
  const { data } = await (await createClient())
    .from("depenses")
    .select("justificatif_path, justificatif_nom")
    .eq("id", texte(f, "depense"))
    .eq("asso_id", asso.id)
    .maybeSingle();
  if (!data?.justificatif_path || !cheminDeLAsso(data.justificatif_path, asso.id)) echec("droits");
  const lien = await createAdminClient()
    .storage.from("docs")
    .createSignedUrl(data.justificatif_path, 60, { download: data.justificatif_nom ?? true });
  if (!lien.data) echec("fichier");
  redirect(lien.data.signedUrl);
}
