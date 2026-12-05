"use server";

import { redirect } from "next/navigation";
import { COMPTES_DEMO } from "./comptes-demo";
import { createClient } from "@/lib/supabase/server";

// Le mot de passe reste côté serveur (variable d'environnement), jamais envoyé au navigateur.
export async function essayerLaDemo(formData: FormData) {
  const login = String(formData.get("login") ?? "");
  const password = process.env.DEMO_PASSWORD ?? process.env.SEED_PASSWORD;
  if (!password || !COMPTES_DEMO.some((c) => c.login === login)) redirect("/connexion?erreur=demo");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: `${login}@example.org`, password });
  if (error) redirect("/connexion?erreur=demo");
  redirect("/accueil");
}
