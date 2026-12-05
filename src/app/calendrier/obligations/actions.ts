"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { cheminDeLAsso } from "@/lib/cloud/fichiers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Coche / décoche une échéance. Écriture réservée au bureau (vérifiée aussi par la RLS). */
export async function basculerObligation(formData: FormData) {
  const assoId = String(formData.get("asso_id"));
  const titre = String(formData.get("titre"));
  const echeance = String(formData.get("echeance"));
  const fait = formData.get("fait") === "1";

  const membre = await requireMember(assoId);
  const echec = () => redirect("/calendrier/obligations?erreur=1");
  if (membre.role !== "bureau" && membre.role !== "admin_espace") echec();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("obligations_asso")
    .update({ fait })
    .match({ asso_id: assoId, titre, echeance })
    .select("id");
  if (error) {
    console.error(error.message);
    echec();
  }
  if (!data?.length) {
    const ajout = await supabase.from("obligations_asso").insert({ asso_id: assoId, titre, echeance, fait });
    if (ajout.error) {
      console.error(ajout.error.message);
      echec();
    }
  }
  revalidatePath("/calendrier/obligations");
}

const FORMATS: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };

function cible(formData: FormData) {
  return {
    asso_id: String(formData.get("asso_id")),
    titre: String(formData.get("titre")),
    echeance: String(formData.get("echeance")),
  };
}

/** Joint (ou remplace) la preuve d'une échéance et la marque faite. Bureau ou admin d'espace. */
export async function joindrePreuve(formData: FormData) {
  const cle = cible(formData);
  const membre = await requireMember(cle.asso_id);
  if (membre.role !== "bureau" && membre.role !== "admin_espace") redirect("/calendrier/obligations?erreur=droits");

  const fichier = formData.get("preuve");
  const extension = fichier instanceof File ? (fichier.name.split(".").pop() ?? "").toLowerCase() : "";
  if (!(fichier instanceof File) || !fichier.size || fichier.size > 4 * 1024 * 1024 || !FORMATS[extension])
    redirect("/calendrier/obligations?erreur=fichier");

  const supabase = await createClient();
  // La ligne d'abord (RLS), le fichier ensuite : rien n'est stocké sans droit d'écriture.
  const { data: existante } = await supabase.from("obligations_asso").select("id").match(cle).limit(1);
  let id = existante?.[0]?.id as string | undefined;
  if (!id) {
    const ajout = await supabase.from("obligations_asso").insert(cle).select("id").single();
    if (ajout.error) redirect("/calendrier/obligations?erreur=droits");
    id = ajout.data.id as string;
  }
  const chemin = `${cle.asso_id}/preuves/${id}.${extension}`;
  const envoi = await createAdminClient()
    .storage.from("docs")
    .upload(chemin, fichier, { contentType: FORMATS[extension], upsert: true });
  if (envoi.error) redirect("/calendrier/obligations?erreur=fichier");

  const { data, error } = await supabase
    .from("obligations_asso")
    .update({ fait: true, preuve_path: chemin, preuve_nom: fichier.name.slice(0, 120) })
    .eq("id", id)
    .select("id");
  if (error || !data.length) redirect("/calendrier/obligations?erreur=droits");
  revalidatePath("/calendrier/obligations");
  redirect("/calendrier/obligations");
}

export async function voirPreuve(formData: FormData) {
  const cle = cible(formData);
  await requireMember(cle.asso_id);
  // La RLS décide : sans droit de lecture, aucune ligne.
  const supabase = await createClient();
  const { data } = await supabase.from("obligations_asso").select("preuve_path, preuve_nom").match(cle).limit(1);
  const ligne = data?.[0];
  if (!ligne?.preuve_path || !cheminDeLAsso(ligne.preuve_path, cle.asso_id)) redirect("/calendrier/obligations?erreur=droits");
  const lien = await createAdminClient()
    .storage.from("docs")
    .createSignedUrl(ligne.preuve_path, 60, { download: ligne.preuve_nom ?? true });
  if (!lien.data) redirect("/calendrier/obligations?erreur=droits");
  redirect(lien.data.signedUrl);
}
