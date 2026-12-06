"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { POSTES } from "@/app/(app)/passation/postes";
import { requireMember } from "@/lib/auth";
import { laisseSansBureau, ROLES_ASSO } from "@/lib/espaces/membres";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type Retour = { erreur?: string; message?: string; motDePasse?: string };

const REFUS = "Seuls le bureau de l'asso et l'admin de l'espace gèrent les membres.";

async function gestionnaire(assoId: string) {
  const moi = await requireMember(assoId);
  return moi.role === "bureau" || moi.role === "admin_espace" ? moi : null;
}

function lireRole(formData: FormData) {
  const role = String(formData.get("role") ?? "");
  const poste = String(formData.get("poste") ?? "");
  if (!Object.hasOwn(ROLES_ASSO, role)) return null;
  if (poste && !Object.hasOwn(POSTES, poste)) return null;
  return { role, poste: poste || null };
}

export async function inviter(_etat: Retour, formData: FormData): Promise<Retour> {
  const assoId = String(formData.get("asso_id") ?? "");
  const moi = await gestionnaire(assoId);
  if (!moi) return { erreur: REFUS };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const nom = String(formData.get("nom") ?? "").trim().slice(0, 80);
  const choix = lireRole(formData);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !choix) return { erreur: "Adresse email ou rôle invalide." };

  // Service role : l'email des profils n'est pas lisible avec les droits de l'utilisateur.
  const admin = createAdminClient();
  const { data: profil, error: e1 } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (e1) return { erreur: "L'invitation a échoué, réessaie." };

  let userId = profil?.id as string | undefined;
  let motDePasse: string | undefined;
  if (!userId) {
    if (!nom) return { erreur: "Aucun compte avec cet email : indique aussi le nom de la personne." };
    motDePasse = randomBytes(12).toString("base64url");
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: motDePasse,
      email_confirm: true,
      user_metadata: { nom },
    });
    if (error || !data.user) return { erreur: "Impossible de créer le compte pour cet email." };
    userId = data.user.id;
  }

  // Écriture avec les droits de l'utilisateur : la RLS vérifie une seconde fois.
  const supabase = await createClient();
  const { error } = await supabase
    .from("membres")
    .insert({ user_id: userId, espace_id: moi.espaceId, asso_id: assoId, ...choix });
  if (error) {
    if (motDePasse) await admin.auth.admin.deleteUser(userId);
    return { erreur: error.code === "23505" ? "Cette personne est déjà membre de l'asso." : "L'invitation a échoué, réessaie." };
  }
  revalidatePath("/espaces", "layout");
  return motDePasse
    ? { message: `Compte créé pour ${email}. Transmets-lui ce mot de passe, il ne sera plus affiché :`, motDePasse }
    : { message: `${email} rejoint l'asso avec son compte existant.` };
}

/** Change le rôle et le poste, ou retire le membre (`retirer`). */
export async function modifierMembre(_etat: Retour, formData: FormData): Promise<Retour> {
  const assoId = String(formData.get("asso_id") ?? "");
  if (!(await gestionnaire(assoId))) return { erreur: REFUS };

  const id = String(formData.get("membre_id") ?? "");
  const retirer = formData.get("action") === "retirer";
  const choix = retirer ? null : lireRole(formData);
  if (!retirer && !choix) return { erreur: "Rôle ou poste invalide." };

  const supabase = await createClient();
  const { data: membres, error: e1 } = await supabase.from("membres").select("id, role").eq("asso_id", assoId);
  if (e1 || !membres.some((m) => m.id === id)) return { erreur: "Membre introuvable." };
  if (laisseSansBureau(membres, id, choix?.role ?? null)) {
    return { erreur: "L'asso doit garder au moins une personne au bureau." };
  }

  const table = supabase.from("membres");
  const requete = choix ? table.update(choix) : table.delete();
  const { data, error } = await requete.eq("id", id).eq("asso_id", assoId).select("id");
  if (error || data.length === 0) return { erreur: "La modification a échoué, réessaie." };
  revalidatePath("/espaces", "layout");
  return { message: retirer ? "Membre retiré." : "Enregistré." };
}
