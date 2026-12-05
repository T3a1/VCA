"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { contexte, STATUTS } from "./donnees";

const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim().slice(0, 200);

function terminer(vue: string, echec: unknown): never {
  const suite = `/taches?vue=${vue === "toutes" ? "toutes" : "mes"}`;
  if (echec) redirect(`${suite}&erreur=1`);
  revalidatePath("/taches");
  redirect(suite);
}

export async function creerTache(vue: string, f: FormData) {
  const { assoId, gere } = await contexte();
  const titre = texte(f, "titre");
  if (!gere || !assoId || !titre) terminer(vue, true);
  const supabase = await createClient();
  const { error } = await supabase.from("taches").insert({
    asso_id: assoId,
    titre,
    responsable_id: texte(f, "responsable") || null,
    echeance: texte(f, "echeance") || null,
  });
  terminer(vue, error);
}

export async function changerStatut(vue: string, tacheId: string, f: FormData) {
  await contexte();
  const statut = texte(f, "statut");
  if (!Object.hasOwn(STATUTS, statut)) terminer(vue, true);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("changer_statut_tache", { p_tache: tacheId, p_statut: statut });
  terminer(vue, error || !data);
}

export async function supprimerTache(vue: string, tacheId: string) {
  await contexte();
  const supabase = await createClient();
  // La RLS réserve la suppression au bureau : aucune ligne supprimée sinon.
  const { data, error } = await supabase.from("taches").delete().eq("id", tacheId).select("id");
  terminer(vue, error || !data?.length);
}
