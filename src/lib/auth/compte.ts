"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifierNouveau } from "./mot-de-passe";

async function utilisateur() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  return { supabase, user };
}

export async function demanderReinitialisation(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const entetes = await headers();
  const origine = entetes.get("origin") ?? `https://${entetes.get("host")}`;
  const supabase = await createClient();
  // Supabase n'accepte que les URL de retour autorisées dans son tableau de bord.
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origine}/connexion/confirmer` });
  if (error) console.error("reinitialisation", error.message);
  // Même réponse que le compte existe ou non ; seule la limite d'envoi est signalée.
  redirect(`/connexion/oubli?etat=${error?.status === 429 ? "limite" : "envoye"}`);
}

export async function changerNom(formData: FormData) {
  const { supabase, user } = await utilisateur();
  const nom = String(formData.get("nom") ?? "").trim().slice(0, 80);
  if (!nom) redirect("/compte?etat=nom-vide");
  const { error } = await supabase.from("profiles").update({ nom }).eq("id", user.id);
  if (error) redirect("/compte?etat=echec");
  revalidatePath("/", "layout");
  redirect("/compte?etat=nom");
}

export async function changerMotDePasse(formData: FormData) {
  const { supabase, user } = await utilisateur();
  const nouveau = String(formData.get("nouveau") ?? "");
  const invalide = verifierNouveau(nouveau, String(formData.get("confirmation") ?? ""));
  if (invalide) redirect(`/compte?etat=${invalide}`);

  // Après un lien « mot de passe oublié », l'ancien mot de passe n'est pas demandé.
  const boite = await cookies();
  if (boite.get("recuperation")?.value !== user.id) {
    const { error } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password: String(formData.get("actuel") ?? ""),
    });
    if (error) redirect("/compte?etat=actuel");
  }
  const { error } = await supabase.auth.updateUser({ password: nouveau });
  if (error) redirect("/compte?etat=echec");
  boite.delete("recuperation");
  redirect("/compte?etat=mot-de-passe");
}
