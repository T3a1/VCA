"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "../../donnees";
import { MODELE } from "./modele";

async function autoriser(evenementId: string) {
  await requireMember();
  const evenement = await lireEvenement(evenementId);
  if (!evenement) redirect("/evenements");
  if (!(await gereEvenement(evenement))) terminer(evenementId, true);
  return { evenement, table: (await createClient()).from("evenement_actions") };
}

function terminer(evenementId: string, echec: boolean): never {
  revalidatePath(`/evenements/${evenementId}`);
  redirect(`/evenements/${evenementId}${echec ? "?checklist=echec" : ""}#organisation`);
}

export async function ajouterAction(evenementId: string, formData: FormData) {
  const { table } = await autoriser(evenementId);
  const libelle = String(formData.get("libelle") ?? "").trim().slice(0, 200);
  if (!libelle) terminer(evenementId, true);
  const { error } = await table.insert({
    evenement_id: evenementId,
    libelle,
    responsable_id: String(formData.get("responsable") ?? "") || null,
    echeance: String(formData.get("echeance") ?? "") || null,
  });
  terminer(evenementId, !!error);
}

/** Ajoute les actions habituelles, datées par rapport au jour de l'événement. */
export async function ajouterModele(evenementId: string) {
  const { evenement, table } = await autoriser(evenementId);
  const debut = Date.parse(evenement.debut);
  const { error } = await table.insert(
    MODELE.map(([libelle, joursAvant]) => ({
      evenement_id: evenementId,
      libelle,
      echeance: new Date(debut - joursAvant * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }),
    })),
  );
  terminer(evenementId, !!error);
}

export async function basculerAction(evenementId: string, actionId: string, fait: boolean) {
  const { table } = await autoriser(evenementId);
  const { data, error } = await table.update({ fait }).eq("id", actionId).eq("evenement_id", evenementId).select("id");
  terminer(evenementId, !!error || !data?.length);
}

export async function retirerAction(evenementId: string, actionId: string) {
  const { table } = await autoriser(evenementId);
  const { data, error } = await table.delete().eq("id", actionId).eq("evenement_id", evenementId).select("id");
  terminer(evenementId, !!error || !data?.length);
}
