"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { cheminDeLAsso, verifierFichier } from "@/lib/cloud/fichiers";
import { analyserFichier, ErreurIngestion, ingestFile, remplacerFichier } from "@/lib/cloud/ingest";
import { masquer } from "@/lib/cloud/masking";
import { ErreurFichier } from "@/lib/cloud/parsers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { lireEtiquettes } from "./etiquettes";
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

type Echec = { ok: false; erreur: string; definitif?: boolean };
export type ResultatImport = { ok: true; documentId: string; masques: number } | Echec;
export type ResultatAnalyse = { ok: true; texte: string; masques: number } | Echec;

const echec = (code: string): Echec => ({ ok: false, erreur: ERREURS[code] });

/** Droits, fichier et dossier : contrôles communs à la relecture et à l'enregistrement. */
async function controlerDepot(formData: FormData) {
  const assoId = String(formData.get("asso"));
  const dossierId = String(formData.get("dossier"));
  const { userId, role } = await requireMember(assoId);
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

  const termes = formData.getAll("terme").map(String);
  return { ok: true as const, assoId, dossierId, userId, fichier, termes };
}

function echecIngestion(cause: unknown): Echec {
  console.error(cause);
  if (cause instanceof ErreurIngestion && cause.cause instanceof ErreurFichier) {
    return { ok: false, erreur: cause.cause.message, definitif: true };
  }
  if (cause instanceof ErreurIngestion && cause.cause instanceof QuotaError) {
    return { ok: false, erreur: MESSAGE_QUOTA };
  }
  return echec(cause instanceof ErreurIngestion ? cause.etape : "enregistrement");
}

/** Texte tel qu'il serait mémorisé, pour relecture. N'écrit rien. */
export async function relireFichier(formData: FormData): Promise<ResultatAnalyse> {
  const depot = await controlerDepot(formData);
  if (!depot.ok) return depot;
  try {
    const { texte, maskedCount } = await analyserFichier(depot.fichier);
    return { ok: true, texte, masques: maskedCount };
  } catch (cause) {
    return echecIngestion(cause);
  }
}

/** Dépose un fichier et renvoie le résultat, sans redirection : le client enchaîne les envois. */
export async function importerFichier(formData: FormData): Promise<ResultatImport> {
  const depot = await controlerDepot(formData);
  if (!depot.ok) return depot;
  const { assoId, dossierId, userId, fichier, termes } = depot;
  try {
    const { documentId, maskedCount } = await ingestFile(assoId, fichier, { dossierId, userId, termes });
    revalidatePath("/cloud");
    return { ok: true, documentId, masques: maskedCount };
  } catch (cause) {
    return echecIngestion(cause);
  }
}

/** Renvoyé aux formulaires de gestion : message d'erreur, ou null si tout s'est bien passé. */
type Gestion = Promise<string | null>;

async function cibleDocument(formData: FormData) {
  const assoId = String(formData.get("asso"));
  const { role } = await requireMember(assoId);
  return role === "bureau" ? { assoId, id: String(formData.get("document")), supabase: await createClient() } : null;
}

async function majDocument(formData: FormData, valeurs: { titre: string } | { dossier_id: string } | { etiquettes: string[] }): Gestion {
  const cible = await cibleDocument(formData);
  if (!cible) return ERREURS.droits;
  const { data, error } = await cible.supabase
    .from("documents")
    .update(valeurs)
    .eq("id", cible.id)
    .eq("asso_id", cible.assoId)
    .select("id");
  // La clé étrangère (dossier_id, asso_id) refuse le dossier d'une autre asso.
  if (error || !data.length) return ERREURS.enregistrement;
  revalidatePath("/cloud");
  return null;
}

export async function renommerDocument(formData: FormData): Gestion {
  const titre = masquer(String(formData.get("titre") ?? "").trim().slice(0, 200)).texte;
  return titre ? majDocument(formData, { titre }) : "Le nom ne peut pas être vide.";
}

export async function deplacerDocument(formData: FormData): Gestion {
  return majDocument(formData, { dossier_id: String(formData.get("dossier")) });
}

export async function etiqueterDocument(formData: FormData): Gestion {
  const saisie = masquer(String(formData.get("etiquettes") ?? "").slice(0, 400)).texte;
  return majDocument(formData, { etiquettes: lireEtiquettes(saisie) });
}

/** Nouvelle version d'un document : l'ancienne reste téléchargeable dans l'historique. */
export async function remplacerDocument(formData: FormData): Gestion {
  const assoId = String(formData.get("asso"));
  const { userId, role } = await requireMember(assoId);
  if (role !== "bureau") return ERREURS.droits;

  const fichier = formData.get("fichier");
  if (!(fichier instanceof File)) return ERREURS.fichier;
  const refus = verifierFichier(fichier.name, fichier.size);
  if (refus) return ERREURS[refus];

  try {
    // La fonction SQL refuse un document qui n'est pas à cette asso.
    await remplacerFichier(assoId, String(formData.get("document")), fichier, userId);
  } catch (cause) {
    return echecIngestion(cause).erreur;
  }
  revalidatePath("/cloud");
  return null;
}

/** Supprime le document, ses extraits (cascade en base) et le fichier original. */
export async function supprimerDocument(formData: FormData): Gestion {
  const cible = await cibleDocument(formData);
  if (!cible) return ERREURS.droits;
  // Lus avant la suppression : la cascade efface les versions avec le document.
  const versions = await cible.supabase
    .from("document_versions")
    .select("storage_path")
    .eq("document_id", cible.id)
    .eq("asso_id", cible.assoId);
  const { data, error } = await cible.supabase
    .from("documents")
    .delete()
    .eq("id", cible.id)
    .eq("asso_id", cible.assoId)
    .select("storage_path");
  if (error || !data.length) return ERREURS.enregistrement;

  // La ligne d'abord : un fichier orphelin est invisible, une ligne sans fichier ne l'est pas.
  const chemins = [...data, ...(versions.data ?? [])]
    .map((l) => l.storage_path as string | null)
    .filter((c): c is string => !!c && cheminDeLAsso(c, cible.assoId));
  if (chemins.length > 0) {
    const retrait = await createAdminClient().storage.from("docs").remove(chemins);
    if (retrait.error) console.error(retrait.error);
  }
  revalidatePath("/cloud");
  return null;
}

export async function telechargerFichier(formData: FormData) {
  const version = formData.get("version");
  const assoId = String(formData.get("asso"));
  await requireMember(assoId);

  // La RLS décide : sans droit de lecture, la ligne n'est pas renvoyée.
  const supabase = await createClient();
  const { data: document } = await supabase
    .from(version ? "document_versions" : "documents")
    .select("titre, storage_path")
    .eq("id", String(version ?? formData.get("document")))
    .eq("asso_id", assoId)
    .maybeSingle();
  if (!document?.storage_path || !cheminDeLAsso(document.storage_path, assoId)) retour(assoId, undefined, "droits");

  const { data } = await createAdminClient()
    .storage.from("docs")
    .createSignedUrl(document.storage_path, 60, { download: document.titre });
  if (!data) retour(assoId, undefined, "fichier");
  redirect(data.signedUrl);
}
