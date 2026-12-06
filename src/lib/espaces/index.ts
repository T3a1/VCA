import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient, getUtilisateur } from "@/lib/supabase/server";

export const COOKIE_ASSO = "asso_active";

export type Espace = { id: string; nom: string; slug: string; description: string | null };
export type Asso = {
  id: string;
  espace_id: string;
  nom: string;
  slug: string;
  type: string;
  description: string | null;
};

/**
 * Espaces et assos du compte connecté (RLS).
 * `mesAssos` : celles dont il est membre, toutes celles de l'espace pour un admin.
 * `active` : celle choisie dans le sélecteur, sinon la première.
 */
export const getContexte = cache(async () => {
  const supabase = await createClient();
  const user = await getUtilisateur();
  if (!user) redirect("/connexion");

  const [espaces, assos, membres] = await Promise.all([
    supabase.from("espaces").select("id, nom, slug, description").order("nom"),
    supabase.from("assos").select("id, espace_id, nom, slug, type, description").order("nom"),
    supabase.from("membres").select("asso_id, espace_id, role, poste").eq("user_id", user.id).order("created_at"),
  ]);
  const erreur = espaces.error ?? assos.error ?? membres.error;
  if (erreur) throw new Error(`contexte: ${erreur.message}`);

  const toutes = (assos.data ?? []) as Asso[];
  const mesAssos = toutes.filter((a) =>
    membres.data!.some(
      (m) => m.asso_id === a.id || (m.role === "admin_espace" && m.espace_id === a.espace_id),
    ),
  );
  const choisie = (await cookies()).get(COOKIE_ASSO)?.value;
  const active = mesAssos.find((a) => a.id === choisie) ?? mesAssos[0] ?? null;

  return {
    espaces: (espaces.data ?? []) as Espace[],
    assos: toutes,
    mesAssos,
    active,
    membres: membres.data!,
  };
});

/** Asso choisie dans le sélecteur, à utiliser par les autres modules. */
export async function getAssoActive(): Promise<Asso | null> {
  return (await getContexte()).active;
}
