"use server";

import { lirePrix } from "@/lib/billetterie";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "@/app/(app)/evenements/donnees";

async function autoriser(id: string) {
  await requireMember();
  const evenement = await lireEvenement(id);
  if (!evenement || !(await gereEvenement(evenement))) redirect("/evenements");
  return createClient();
}

function terminer(id: string, echec: boolean): never {
  revalidatePath(`/inscription/gestion/${id}`);
  redirect(`/inscription/gestion/${id}${echec ? "?erreur=1" : ""}`);
}

export async function regler(id: string, formData: FormData) {
  const supabase = await autoriser(id);
  const capacite = Number(formData.get("capacite") || 0);
  const { error } = await supabase.from("inscription_reglages").upsert({
    evenement_id: id,
    ouvertes: formData.get("ouvertes") === "on",
    capacite: Number.isInteger(capacite) && capacite > 0 ? capacite : null,
  });
  terminer(id, !!error);
}

export async function retirer(id: string, inscriptionId: string) {
  const supabase = await autoriser(id);
  const { data, error } = await supabase
    .from("inscriptions")
    .delete()
    .eq("id", inscriptionId)
    .eq("evenement_id", id)
    .select("id");
  terminer(id, !!error || !data?.length);
}

/** Pointe (ou dépointe) un inscrit ; `retour` ramène sur la page d'où vient le geste. */
export async function pointer(id: string, inscriptionId: string, present: boolean, retour: string) {
  const supabase = await autoriser(id);
  const { data, error } = await supabase
    .from("inscriptions")
    .update({ present_at: present ? new Date().toISOString() : null })
    .eq("id", inscriptionId)
    .eq("evenement_id", id)
    .select("id");
  const base = `/inscription/gestion/${id}${retour}`;
  revalidatePath(`/inscription/gestion/${id}`);
  redirect(error || !data?.length ? `${base}${base.includes("?") ? "&" : "?"}erreur=1` : base);
}

export async function ajouterTarif(id: string, formData: FormData) {
  const supabase = await autoriser(id);
  const nom = String(formData.get("nom") ?? "").trim().slice(0, 80);
  const prix = lirePrix(String(formData.get("prix") ?? ""));
  const places = Number(formData.get("places") || 0);
  if (!nom || prix === null) terminer(id, true);
  const { error } = await supabase.from("billet_tarifs").insert({ evenement_id: id, nom, prix, places: Number.isInteger(places) && places > 0 ? places : null });
  terminer(id, !!error);
}

export async function retirerTarif(id: string, tarifId: string) {
  const supabase = await autoriser(id);
  const { error } = await supabase.from("billet_tarifs").delete().eq("id", tarifId).eq("evenement_id", id);
  terminer(id, !!error);
}
