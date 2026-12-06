"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { MODULES } from "@/lib/modules";
import { createClient } from "@/lib/supabase/server";

/** Asso active et module demandé, après contrôle du rôle (la RLS le vérifie aussi). */
async function cible(formData: FormData) {
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const { role } = await requireMember(asso.id);
  if (role !== "bureau" && role !== "admin_espace") redirect("/modules?erreur=droits");
  const choisi = MODULES.find((m) => m.id === formData.get("module") && m.categorie !== "socle");
  if (!choisi) redirect("/modules?erreur=inconnu");
  return { assoId: asso.id, choisi, supabase: await createClient() };
}

function terminer(erreur?: { message: string } | null) {
  if (erreur) console.error(erreur.message);
  // Le menu et l'accueil dépendent des modules installés.
  revalidatePath("/", "layout");
  // Sans erreur, on reste sur place : le menu s'anime sans rechargement ni saut de page.
  if (erreur) redirect("/modules?erreur=enregistrement");
}

export async function installer(formData: FormData) {
  const { assoId, choisi, supabase } = await cible(formData);
  const lignes = [choisi.id, ...(choisi.requiert ?? [])].map((id) => ({ asso_id: assoId, module_id: id }));
  const { error } = await supabase
    .from("asso_modules")
    .upsert(lignes, { onConflict: "asso_id,module_id", ignoreDuplicates: true });
  terminer(error);
}

/** Retire le module et ceux qui en dépendent. Leurs données restent en base. */
export async function retirer(formData: FormData) {
  const { assoId, choisi, supabase } = await cible(formData);
  const ids = [choisi.id, ...MODULES.filter((m) => m.requiert?.includes(choisi.id)).map((m) => m.id)];
  const { error } = await supabase.from("asso_modules").delete().eq("asso_id", assoId).in("module_id", ids);
  terminer(error);
}
