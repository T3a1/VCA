"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { cheminDeLAsso } from "@/lib/cloud/fichiers";
import { getAssoActive } from "@/lib/espaces";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { lireMontant } from "../montants";

const FORMATS: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };
const TAILLE_MAX = 4 * 1024 * 1024;
const UUID = /^[0-9a-f-]{36}$/i;
const texte = (f: FormData, nom: string, max = 200) => String(f.get(nom) ?? "").trim().slice(0, max);

const fin = (code?: string): never => {
  revalidatePath("/tresorerie/frais");
  redirect(`/tresorerie/frais${code ? `?retour=${code}` : ""}`);
};

async function acteur() {
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const { role, userId } = await requireMember(asso.id);
  return { asso, userId, bureau: role === "bureau", supabase: await createClient() };
}

export async function deposer(f: FormData) {
  const { asso, supabase } = await acteur();
  const libelle = texte(f, "libelle");
  const montant = lireMontant(texte(f, "montant"));
  if (!libelle || !montant) return fin("champs");
  const saisi = f.get("justificatif");
  const fichier = saisi instanceof File && saisi.size > 0 ? saisi : null;
  const ext = fichier?.name.split(".").pop()?.toLowerCase() ?? "";
  if (!fichier || fichier.size > TAILLE_MAX || !Object.hasOwn(FORMATS, ext)) return fin("fichier");

  const id = crypto.randomUUID();
  const chemin = `${asso.id}/frais/${id}.${ext}`;
  const date = texte(f, "date");
  const { error } = await supabase.from("notes_frais").insert({
    id,
    asso_id: asso.id,
    libelle,
    montant,
    ...(/^\d{4}-\d{2}-\d{2}$/.test(date) ? { date_depense: date } : {}),
    justificatif_path: chemin,
    justificatif_nom: fichier.name.slice(0, 120),
  });
  if (error) return fin("champs");
  const envoi = await createAdminClient().storage.from("docs").upload(chemin, fichier, { contentType: FORMATS[ext] });
  if (envoi.error) {
    console.error(envoi.error);
    await supabase.from("notes_frais").delete().eq("id", id);
    return fin("fichier");
  }
  fin("depose");
}

/** Valide : la dépense est créée avec le justificatif (copié), puis la note est marquée traitée. */
export async function valider(f: FormData) {
  const { asso, userId, bureau, supabase } = await acteur();
  const id = texte(f, "note");
  if (!bureau || !UUID.test(id)) return fin("droits");
  const { data: note } = await supabase.from("notes_frais").select("*").eq("id", id).eq("asso_id", asso.id).eq("statut", "en_attente").maybeSingle();
  if (!note) return fin("droits");

  const admin = createAdminClient();
  const depenseId = crypto.randomUUID();
  let chemin: string | null = null;
  if (note.justificatif_path && cheminDeLAsso(note.justificatif_path, asso.id)) {
    const ext = String(note.justificatif_path).split(".").pop();
    chemin = `${asso.id}/justificatifs/${depenseId}.${ext}`;
    const copie = await admin.storage.from("docs").copy(note.justificatif_path, chemin);
    if (copie.error) {
      console.error(copie.error);
      chemin = null;
    }
  }
  const { error } = await supabase.from("depenses").insert({
    id: depenseId,
    asso_id: asso.id,
    libelle: `Remboursement : ${note.libelle}`.slice(0, 200),
    montant: note.montant,
    date_depense: note.date_depense,
    justificatif_path: chemin,
    justificatif_nom: chemin ? note.justificatif_nom : null,
  });
  if (error) return fin("champs");
  await supabase
    .from("notes_frais")
    .update({ statut: "validee", traite_par: userId, traite_le: new Date().toISOString(), depense_id: depenseId })
    .eq("id", id);
  fin("validee");
}

export async function refuser(f: FormData) {
  const { asso, userId, bureau, supabase } = await acteur();
  const id = texte(f, "note");
  if (!bureau || !UUID.test(id)) return fin("droits");
  await supabase
    .from("notes_frais")
    .update({ statut: "refusee", motif_refus: texte(f, "motif", 300) || null, traite_par: userId, traite_le: new Date().toISOString() })
    .eq("id", id)
    .eq("asso_id", asso.id)
    .eq("statut", "en_attente");
  fin("refusee");
}

export async function retirer(f: FormData) {
  const { asso, supabase } = await acteur();
  const id = texte(f, "note");
  if (!UUID.test(id)) return fin("droits");
  const { data } = await supabase.from("notes_frais").delete().eq("id", id).eq("asso_id", asso.id).select("justificatif_path");
  const chemin = data?.[0]?.justificatif_path;
  if (chemin && cheminDeLAsso(chemin, asso.id)) await createAdminClient().storage.from("docs").remove([chemin]);
  fin();
}

export async function voirJustificatif(f: FormData) {
  const { asso, supabase } = await acteur();
  const id = texte(f, "note");
  if (!UUID.test(id)) return fin("droits");
  // La RLS décide : le demandeur ou le bureau seulement.
  const { data } = await supabase.from("notes_frais").select("justificatif_path, justificatif_nom").eq("id", id).eq("asso_id", asso.id).maybeSingle();
  if (!data?.justificatif_path || !cheminDeLAsso(data.justificatif_path, asso.id)) return fin("droits");
  const lien = await createAdminClient().storage.from("docs").createSignedUrl(data.justificatif_path, 60, { download: data.justificatif_nom ?? true });
  if (!lien.data) return fin("fichier");
  redirect(lien.data.signedUrl);
}
