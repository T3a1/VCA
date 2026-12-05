"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { verifierFichier } from "@/lib/cloud/fichiers";
import { ErreurIngestion, ingestFile } from "@/lib/cloud/ingest";
import { ErreurFichier } from "@/lib/cloud/parsers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ERREURS, POSTES } from "./postes";

function retour(assoId: string, dossierId?: string, erreur?: string, apercu?: string): never {
  const params = new URLSearchParams({ asso: assoId });
  if (dossierId) params.set("dossier", dossierId);
  if (erreur) params.set("erreur", erreur);
  if (apercu) params.set("apercu", apercu);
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

export type ResultatImport = { ok: true; documentId: string; masques: number } | { ok: false; erreur: string; definitif?: boolean };

/** Dépose un fichier et renvoie le résultat, sans redirection : le client enchaîne les envois. */
export async function importerFichier(formData: FormData): Promise<ResultatImport> {
  const assoId = String(formData.get("asso"));
  const dossierId = String(formData.get("dossier"));
  const { userId, role } = await requireMember(assoId);
  const echec = (code: string): ResultatImport => ({ ok: false, erreur: ERREURS[code] });
  if (role !== "bureau") return echec("droits");

  const fichier = formData.get("fichier");
  if (!(fichier instanceof File)) return echec("fichier");
  const refus = verifierFichier(fichier.name, fichier.size);
  if (refus) return echec(refus);

  const supabase = await createClient();
  const { data: dossier } = await supabase
    .from("dossiers")
    .select("id")
    .eq("id", dossierId)
    .eq("asso_id", assoId)
    .maybeSingle();
  if (!dossier) return echec("droits");

  try {
    const { documentId, maskedCount } = await ingestFile(assoId, fichier, { dossierId, userId });
    revalidatePath("/cloud");
    return { ok: true, documentId, masques: maskedCount };
  } catch (cause) {
    console.error(cause);
    if (cause instanceof ErreurIngestion && cause.cause instanceof ErreurFichier) {
      return { ok: false, erreur: cause.cause.message, definitif: true };
    }
    if (cause instanceof ErreurIngestion && cause.cause instanceof QuotaError) {
      return { ok: false, erreur: MESSAGE_QUOTA };
    }
    return echec(cause instanceof ErreurIngestion ? cause.etape : "enregistrement");
  }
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
