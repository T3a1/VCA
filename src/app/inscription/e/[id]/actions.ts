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

  const tarif = champ("tarif");
  const { data, error } = await createAdminClient().rpc(
    "inscrire",
    /^[0-9a-f-]{36}$/i.test(tarif) ? { p_evenement: id, p_nom: nom, p_email: email, p_tarif: tarif } : { p_evenement: id, p_nom: nom, p_email: email },
  );
  if (error) {
    console.error(`inscrire: ${error.message}`);
    retour("erreur");
  }
  // Billet à QR code : absent tant que la migration du pointage n'est pas appliquée.
  if (data === "ok") {
    const { data: billet } = await createAdminClient()
      .from("inscriptions")
      .select("code")
      .eq("evenement_id", id)
      .eq("email", email.toLowerCase())
      .maybeSingle();
    if (billet?.code) redirect(`/inscription/e/${encodeURIComponent(id)}?etat=ok&billet=${billet.code}`);
  }
  retour(String(data));
}
