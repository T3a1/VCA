"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { parisVersIso } from "@/app/(app)/evenements/dates";
import { createClient } from "@/lib/supabase/server";
import { contexte, peutEcrire } from "./donnees";

const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim().slice(0, 200);

export async function creerReunion(f: FormData) {
  const { membre, assoId, ecrit } = await contexte();
  const titre = texte(f, "titre");
  const debut = parisVersIso(texte(f, "debut"));
  if (!ecrit || !assoId || !titre || !debut) redirect("/reunions?erreur=1");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reunions")
    .insert({ asso_id: assoId, titre, debut, lieu: texte(f, "lieu") || null, created_by: membre.userId })
    .select("id")
    .single();
  if (error) redirect("/reunions?erreur=1");
  revalidatePath("/reunions");
  redirect(`/reunions/${data.id}`);
}

/** Client Supabase si le membre peut modifier cette réunion, sinon retour avec erreur. */
async function ecriture(reunionId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("reunions").select("asso_id").eq("id", reunionId).maybeSingle();
  if (!data || !(await peutEcrire(data.asso_id))) redirect("/reunions?erreur=1");
  return supabase;
}

function terminer(reunionId: string, echec: unknown): never {
  if (echec) redirect(`/reunions/${reunionId}?erreur=1`);
  revalidatePath(`/reunions/${reunionId}`);
  redirect(`/reunions/${reunionId}`);
}

export async function ajouterPoint(reunionId: string, f: FormData) {
  const supabase = await ecriture(reunionId);
  const titre = texte(f, "titre");
  const minutes = Number(texte(f, "minutes")) || null;
  if (!titre) terminer(reunionId, true);
  const { error } = await supabase.from("reunion_points").insert({ reunion_id: reunionId, titre, minutes });
  terminer(reunionId, error);
}

export async function retirerPoint(reunionId: string, pointId: string) {
  const supabase = await ecriture(reunionId);
  const { error } = await supabase.from("reunion_points").delete().eq("id", pointId).eq("reunion_id", reunionId);
  terminer(reunionId, error);
}

export async function supprimerReunion(reunionId: string, f: FormData) {
  const supabase = await ecriture(reunionId);
  if (f.get("confirme") !== "on") terminer(reunionId, true);
  const { error } = await supabase.from("reunions").delete().eq("id", reunionId);
  if (error) terminer(reunionId, error);
  revalidatePath("/reunions");
  redirect("/reunions");
}
