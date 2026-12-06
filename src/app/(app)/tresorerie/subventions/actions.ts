"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cheminDeLAsso } from "@/lib/cloud/fichiers";
import { STATUTS } from "@/lib/subventions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "../acces";
import { lireMontant } from "../montants";

const FORMATS: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
const TAILLE_MAX = 6 * 1024 * 1024;
const UUID = /^[0-9a-f-]{36}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const texte = (f: FormData, nom: string, max = 200) => String(f.get(nom) ?? "").trim().slice(0, max);
const date = (f: FormData, nom: string) => (DATE.test(texte(f, nom)) ? texte(f, nom) : null);

function retour(id: string | null, code?: string): never {
  revalidatePath("/tresorerie/subventions");
  if (id) revalidatePath(`/tresorerie/subventions/${id}`);
  const q = code ? `?retour=${code}` : "";
  redirect(id ? `/tresorerie/subventions/${id}${q}` : `/tresorerie/subventions${q}`);
}

async function bureau() {
  const { asso, ecrit } = await contexte();
  if (!ecrit) redirect("/tresorerie/subventions?retour=droits");
  return { asso, supabase: await createClient() };
}

export async function creer(f: FormData) {
  const { asso, supabase } = await bureau();
  const titre = texte(f, "titre");
  const demande = texte(f, "montant") ? lireMontant(texte(f, "montant")) : 0;
  if (!titre || demande === null) retour(null, "champs");
  const { data, error } = await supabase
    .from("subventions")
    .insert({ asso_id: asso.id, titre, organisme: texte(f, "organisme"), montant_demande: demande, evenement_id: UUID.test(texte(f, "evenement")) ? texte(f, "evenement") : null })
    .select("id")
    .single();
  if (error) retour(null, "champs");
  retour(data.id, "creee");
}

export async function enregistrer(id: string, f: FormData) {
  const { asso, supabase } = await bureau();
  if (!UUID.test(id)) retour(null, "droits");
  const statut = texte(f, "statut");
  const demande = lireMontant(texte(f, "montant_demande") || "0");
  const accordeSaisi = texte(f, "montant_accorde");
  const accorde = accordeSaisi ? lireMontant(accordeSaisi) : null;
  if (!texte(f, "titre") || demande === null || (accordeSaisi && accorde === null) || !(STATUTS as readonly string[]).includes(statut)) retour(id, "champs");
  const { error } = await supabase
    .from("subventions")
    .update({
      titre: texte(f, "titre"),
      organisme: texte(f, "organisme"),
      statut,
      montant_demande: demande,
      montant_accorde: accorde,
      date_envoi: date(f, "date_envoi"),
      date_reponse: date(f, "date_reponse"),
      echeance_compte_rendu: date(f, "echeance"),
      notes: texte(f, "notes", 2000),
    })
    .eq("id", id)
    .eq("asso_id", asso.id);
  retour(id, error ? "champs" : "enregistree");
}

export async function supprimer(id: string) {
  const { asso, supabase } = await bureau();
  if (!UUID.test(id)) retour(null, "droits");
  const { data: pieces } = await supabase.from("subvention_pieces").select("chemin").eq("subvention_id", id);
  const { error } = await supabase.from("subventions").delete().eq("id", id).eq("asso_id", asso.id);
  if (error) retour(id, "droits");
  const chemins = (pieces ?? []).map((p) => p.chemin as string).filter((c) => cheminDeLAsso(c, asso.id));
  if (chemins.length) await createAdminClient().storage.from("docs").remove(chemins);
  retour(null, "supprimee");
}

export async function ajouterPiece(id: string, f: FormData) {
  const { asso, supabase } = await bureau();
  const saisi = f.get("piece");
  const fichier = saisi instanceof File && saisi.size > 0 ? saisi : null;
  const ext = fichier?.name.split(".").pop()?.toLowerCase() ?? "";
  if (!UUID.test(id) || !fichier || fichier.size > TAILLE_MAX || !Object.hasOwn(FORMATS, ext)) retour(id, "fichier");
  // La RLS vérifie que la subvention est bien celle de l'asso du bureau.
  const { data: s } = await supabase.from("subventions").select("id").eq("id", id).eq("asso_id", asso.id).maybeSingle();
  if (!s) retour(null, "droits");
  const chemin = `${asso.id}/subventions/${id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.from("subvention_pieces").insert({ subvention_id: id, nom: fichier.name.slice(0, 120), chemin });
  if (error) retour(id, "fichier");
  const envoi = await createAdminClient().storage.from("docs").upload(chemin, fichier, { contentType: FORMATS[ext] });
  if (envoi.error) {
    console.error(envoi.error);
    await supabase.from("subvention_pieces").delete().eq("chemin", chemin);
    retour(id, "fichier");
  }
  retour(id, "piece");
}

export async function retirerPiece(id: string, f: FormData) {
  const { asso, supabase } = await bureau();
  const pieceId = texte(f, "piece");
  if (!UUID.test(id) || !UUID.test(pieceId)) retour(null, "droits");
  const { data } = await supabase.from("subvention_pieces").delete().eq("id", pieceId).eq("subvention_id", id).select("chemin");
  const chemin = data?.[0]?.chemin as string | undefined;
  if (chemin && cheminDeLAsso(chemin, asso.id)) await createAdminClient().storage.from("docs").remove([chemin]);
  retour(id);
}

export async function voirPiece(id: string, f: FormData) {
  const { asso, lit } = await contexte();
  const pieceId = texte(f, "piece");
  if (!lit || !UUID.test(id) || !UUID.test(pieceId)) retour(null, "droits");
  const { data } = await (await createClient()).from("subvention_pieces").select("chemin, nom").eq("id", pieceId).eq("subvention_id", id).maybeSingle();
  if (!data || !cheminDeLAsso(data.chemin, asso.id)) retour(id, "droits");
  const lien = await createAdminClient().storage.from("docs").createSignedUrl(data.chemin, 60, { download: data.nom });
  if (!lien.data) retour(id, "fichier");
  redirect(lien.data.signedUrl);
}
