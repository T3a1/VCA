"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { purger } from "@/lib/cloud/corbeille";
import { createAdminClient } from "@/lib/supabase/admin";

async function bureau(formData: FormData) {
  const assoId = String(formData.get("asso"));
  const { role } = await requireMember(assoId);
  return role === "bureau" ? { assoId, id: String(formData.get("document")) } : null;
}

export async function restaurerDocument(formData: FormData) {
  const cible = await bureau(formData);
  if (!cible) return;
  const { error } = await createAdminClient()
    .from("documents")
    .update({ supprime_le: null })
    .eq("asso_id", cible.assoId)
    .eq("id", cible.id);
  if (error) console.error(error.message);
  revalidatePath("/cloud", "layout");
}

export async function supprimerDefinitivement(formData: FormData) {
  const cible = await bureau(formData);
  if (!cible) return;
  await purger(cible.assoId, [cible.id]);
  revalidatePath("/cloud/corbeille");
}
