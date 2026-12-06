import { redirect } from "next/navigation";
import { cache } from "react";
import { getContexte } from "@/lib/espaces";
import { getUtilisateur } from "@/lib/supabase/server";

export type Role = "admin_espace" | "bureau" | "ancien" | "membre";

export type CurrentMember = {
  userId: string;
  assoId: string | null; // null pour un admin d'espace hors d'une asso
  espaceId: string;
  role: Role;
  poste: string | null;
};

/**
 * Membre connecté, ou null (non connecté / sans droit).
 * Avec `assoId` : son rôle dans cette asso (un admin de l'espace y a accès en `admin_espace`).
 * Sans : sa première appartenance à une asso, sinon son rôle d'admin d'espace.
 */
export const getCurrentMember = cache(async (assoId?: string): Promise<CurrentMember | null> => {
  const user = await getUtilisateur();
  if (!user) return null;

  // Les appartenances sont déjà lues (une fois par requête) pour le contexte : pas de seconde lecture de `membres`.
  const { membres: data, assos } = await getContexte();

  let membre = assoId
    ? data.find((m) => m.asso_id === assoId)
    : (data.find((m) => m.asso_id) ?? data[0]);

  if (!membre && assoId) {
    const espaceId = assos.find((a) => a.id === assoId)?.espace_id;
    membre = data.find((m) => m.role === "admin_espace" && m.espace_id === espaceId);
  }
  if (!membre) return null;

  return {
    userId: user.id,
    assoId: assoId ?? membre.asso_id,
    espaceId: membre.espace_id,
    role: membre.role as Role,
    poste: membre.poste,
  };
});

/** Comme getCurrentMember, mais redirige vers /connexion si absent. */
export async function requireMember(assoId?: string): Promise<CurrentMember> {
  const membre = await getCurrentMember(assoId);
  if (!membre) redirect("/connexion?erreur=acces");
  return membre;
}
