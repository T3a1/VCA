"use server";

import { createClient } from "@/lib/supabase/server";

export type Genre = "note" | "decision" | "action";
export type Ligne = { id: string; genre: Genre; contenu: string; auteur: string; auteurId: string; maj: string };

const UUID = /^[0-9a-f-]{36}$/i;
const GENRES: Genre[] = ["note", "decision", "action"];
const absente = (code?: string) => code === "PGRST205" || code === "42P01";

/** Lignes du compte rendu partagé, dans l'ordre d'écriture. Table absente = liste vide. La RLS limite aux membres de l'asso. */
export async function lireLignes(reunionId: string): Promise<{ lignes: Ligne[]; moi: string | null }> {
  if (!UUID.test(reunionId)) return { lignes: [], moi: null };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("reunion_notes_live")
    .select("id, genre, contenu, auteur_id, maj_le, profiles(nom)")
    .eq("reunion_id", reunionId)
    .order("created_at")
    .limit(500);
  if (error) {
    if (!absente(error.code)) console.error(error.message);
    return { lignes: [], moi: user?.id ?? null };
  }
  return {
    moi: user?.id ?? null,
    lignes: data.map((l) => {
      const p = l.profiles as { nom: string } | { nom: string }[] | null;
      return {
        id: l.id as string,
        genre: l.genre as Genre,
        contenu: l.contenu as string,
        auteurId: l.auteur_id as string,
        auteur: (Array.isArray(p) ? p[0]?.nom : p?.nom)?.trim() || "Membre",
        maj: l.maj_le as string,
      };
    }),
  };
}

export async function ajouterLigne(reunionId: string, genre: Genre, contenu: string): Promise<boolean> {
  const texte = contenu.trim().slice(0, 1000);
  if (!UUID.test(reunionId) || !texte || !GENRES.includes(genre)) return false;
  const { error } = await (await createClient()).from("reunion_notes_live").insert({ reunion_id: reunionId, genre, contenu: texte });
  return !error;
}

export async function modifierLigne(id: string, contenu: string): Promise<boolean> {
  const texte = contenu.trim().slice(0, 1000);
  if (!UUID.test(id) || !texte) return false;
  const { data, error } = await (await createClient())
    .from("reunion_notes_live")
    .update({ contenu: texte, maj_le: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  return !error && data.length > 0;
}

export async function supprimerLigne(id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const { data, error } = await (await createClient()).from("reunion_notes_live").delete().eq("id", id).select("id");
  return !error && data.length > 0;
}
