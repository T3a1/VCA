"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";

/** Valide une échéance proposée par l'IA : elle rejoint le suivi des obligations. Réservé au bureau (RLS comprise). */
export async function validerEcheance(formData: FormData) {
  const membre = await requireMember((await getAssoActive())?.id);
  const titre = String(formData.get("titre") ?? "").trim().slice(0, 200);
  const echeance = String(formData.get("echeance") ?? "");
  if (membre.role !== "bureau" || !membre.assoId || !titre || !/^\d{4}-\d{2}-\d{2}$/.test(echeance)) {
    redirect("/calendrier/echeances?erreur=1");
  }
  const { error } = await (await createClient()).from("obligations_asso").insert({ asso_id: membre.assoId, titre, echeance, fait: false });
  if (error) {
    console.error(error.message);
    redirect("/calendrier/echeances?erreur=1");
  }
  revalidatePath("/calendrier/echeances");
  revalidatePath("/calendrier/obligations");
  redirect("/calendrier/echeances");
}
