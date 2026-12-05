"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { POSTES, SOURCES, TAILLE_MAX } from "./postes";

function retour(assoId: string, dossierId?: string, erreur?: string): never {
  const params = new URLSearchParams({ asso: assoId });
  if (dossierId) params.set("dossier", dossierId);
  if (erreur) params.set("erreur", erreur);
  revalidatePath("/cloud");
  redirect(`/cloud?${params}`);
}

async function requireBureau(assoId: string) {
  const membre = await requireMember(assoId);
  if (membre.role !== "bureau") retour(assoId, undefined, "droits");
  return membre;
}

export async function creerDossiersParPoste(formData: FormData) {
  const assoId = String(formData.get("asso"));
  await requireBureau(assoId);
  const supabase = await createClient();

  const { data: existants } = await supabase.from("dossiers").select("nom").eq("asso_id", assoId);
  const noms = new Set(existants?.map((d) => d.nom));
  const manquants = POSTES.filter((p) => !noms.has(p.nom)).map((p) => ({
    asso_id: assoId,
    nom: p.nom,
    poste: p.poste,
    roles_lecture: p.poste ? ["bureau", "ancien"] : ["bureau", "ancien", "membre"],
  }));

  if (manquants.length > 0) {
    const { error } = await supabase.from("dossiers").insert(manquants);
    if (error) retour(assoId, undefined, "enregistrement");
  }
  retour(assoId);
}

export async function creerDossier(formData: FormData) {
  const assoId = String(formData.get("asso"));
  await requireBureau(assoId);
  const nom = String(formData.get("nom") ?? "").trim();
  if (!nom) retour(assoId);

  const roles = ["bureau", ...["ancien", "membre"].filter((r) => formData.get(r) === "on")];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dossiers")
    .insert({ asso_id: assoId, nom, roles_lecture: roles })
    .select("id")
    .single();
  if (error) retour(assoId, undefined, "enregistrement");
  retour(assoId, data.id);
}

export async function deposerFichier(formData: FormData) {
  const assoId = String(formData.get("asso"));
  const dossierId = String(formData.get("dossier"));
  const { userId } = await requireBureau(assoId);

  const fichier = formData.get("fichier");
  if (!(fichier instanceof File) || fichier.size === 0) retour(assoId, dossierId, "fichier");
  if (fichier.size > TAILLE_MAX) retour(assoId, dossierId, "taille");
  const source = SOURCES[fichier.name.split(".").pop()?.toLowerCase() ?? ""];
  if (!source) retour(assoId, dossierId, "format");

  const supabase = await createClient();
  const { data: dossier } = await supabase
    .from("dossiers")
    .select("id")
    .eq("id", dossierId)
    .eq("asso_id", assoId)
    .maybeSingle();
  if (!dossier) retour(assoId, undefined, "droits");

  // Clé Storage sans accents ni caractères spéciaux ; le titre garde le nom d'origine.
  const nomSur = fichier.name.normalize("NFD").replace(/[^\w.-]+/g, "_");
  const chemin = `${assoId}/${crypto.randomUUID()}/${nomSur}`;
  const storage = createAdminClient().storage.from("docs");
  const envoi = await storage.upload(chemin, fichier, { contentType: fichier.type || undefined });
  if (envoi.error) retour(assoId, dossierId, "enregistrement");

  const { error } = await supabase.from("documents").insert({
    asso_id: assoId,
    dossier_id: dossierId,
    titre: fichier.name,
    source,
    storage_path: chemin,
    uploaded_by: userId,
  });
  if (error) {
    await storage.remove([chemin]);
    retour(assoId, dossierId, "enregistrement");
  }
  retour(assoId, dossierId);
}

export async function telechargerFichier(formData: FormData) {
  const assoId = String(formData.get("asso"));
  await requireMember(assoId);

  // La RLS décide : sans droit de lecture, la ligne n'est pas renvoyée.
  const supabase = await createClient();
  const { data: document } = await supabase
    .from("documents")
    .select("titre, storage_path")
    .eq("id", String(formData.get("document")))
    .eq("asso_id", assoId)
    .maybeSingle();
  if (!document?.storage_path) retour(assoId, undefined, "droits");

  const { data } = await createAdminClient()
    .storage.from("docs")
    .createSignedUrl(document.storage_path, 60, { download: document.titre });
  if (!data) retour(assoId, undefined, "fichier");
  redirect(data.signedUrl);
}
