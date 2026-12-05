"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Coche / décoche une échéance. Écriture réservée au bureau (vérifiée aussi par la RLS). */
export async function basculerObligation(formData: FormData) {
  const assoId = String(formData.get("asso_id"));
  const titre = String(formData.get("titre"));
  const echeance = String(formData.get("echeance"));
  const fait = formData.get("fait") === "1";

  const membre = await requireMember(assoId);
  const echec = () => redirect("/calendrier/obligations?erreur=1");
  if (membre.role !== "bureau" && membre.role !== "admin_espace") echec();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("obligations_asso")
    .update({ fait })
    .match({ asso_id: assoId, titre, echeance })
    .select("id");
  if (error) {
    console.error(error.message);
    echec();
  }
  if (!data?.length) {
    const ajout = await supabase.from("obligations_asso").insert({ asso_id: assoId, titre, echeance, fait });
    if (ajout.error) {
      console.error(ajout.error.message);
      echec();
    }
  }
  revalidatePath("/calendrier/obligations");
}
