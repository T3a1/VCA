"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

export async function sInscrire(id: string, formData: FormData) {
  const retour = (etat: string): never => redirect(`/inscription/e/${encodeURIComponent(id)}?etat=${etat}`);
  const champ = (n: string) => String(formData.get(n) ?? "").trim();
  if (champ("site")) retour("ok"); // champ piège : seuls les robots le remplissent

  const nom = champ("nom").slice(0, 100);
  const email = champ("email").slice(0, 200);
  if (!nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) retour("saisie");

  const { data, error } = await createAdminClient().rpc("inscrire", { p_evenement: id, p_nom: nom, p_email: email });
  if (error) {
    console.error(`inscrire: ${error.message}`);
    retour("erreur");
  }
  retour(String(data));
}
