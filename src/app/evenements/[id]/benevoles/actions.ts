"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parisVersIso } from "../../dates";
import { gereEvenement, lireEvenement } from "../../donnees";

function terminer(evenementId: string, etat?: "echec" | "complet"): never {
  revalidatePath(`/evenements/${evenementId}`);
  redirect(`/evenements/${evenementId}${etat ? `?benevoles=${etat}` : ""}#benevoles`);
}

async function autoriser(evenementId: string) {
  await requireMember();
  const evenement = await lireEvenement(evenementId);
  if (!evenement) redirect("/evenements");
  if (!(await gereEvenement(evenement))) terminer(evenementId, "echec");
  return (await createClient()).from("benevole_creneaux");
}

export async function ajouterCreneau(evenementId: string, f: FormData) {
  const table = await autoriser(evenementId);
  const champ = (nom: string) => String(f.get(nom) ?? "").trim();
  const libelle = champ("libelle").slice(0, 200);
  const debut = parisVersIso(champ("debut"));
  const fin = parisVersIso(champ("fin"));
  const places = Number(champ("places"));
  if (!libelle || !debut || !fin || fin <= debut || !Number.isInteger(places) || places < 1) terminer(evenementId, "echec");
  const { error } = await table.insert({ evenement_id: evenementId, libelle, debut, fin, places });
  terminer(evenementId, error ? "echec" : undefined);
}

export async function retirerCreneau(evenementId: string, creneauId: string) {
  const table = await autoriser(evenementId);
  const { error } = await table.delete().eq("id", creneauId).eq("evenement_id", evenementId);
  terminer(evenementId, error ? "echec" : undefined);
}

export async function sInscrire(evenementId: string, creneauId: string) {
  await requireMember();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("s_inscrire_benevole", { p_creneau: creneauId });
  terminer(evenementId, error ? "echec" : data === "ok" ? undefined : data === "complet" ? "complet" : "echec");
}

/** Se désinscrire, ou retirer quelqu'un pour le bureau : la RLS tranche. */
export async function desinscrire(evenementId: string, creneauId: string, userId: string) {
  await requireMember();
  const supabase = await createClient();
  const { data, error } = await supabase.from("benevoles").delete().eq("creneau_id", creneauId).eq("user_id", userId).select("user_id");
  terminer(evenementId, error || !data?.length ? "echec" : undefined);
}
