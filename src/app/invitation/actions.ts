"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Première connexion d'une personne invitée : mot de passe provisoire, puis choix du sien. */
export async function accepterInvitation(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("provisoire") ?? "").trim(),
  });
  if (error) redirect("/invitation?erreur=identifiants");
  redirect("/compte?etat=invitation");
}
