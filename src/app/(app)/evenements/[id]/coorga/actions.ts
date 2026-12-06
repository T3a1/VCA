"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentMember, requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { lireEvenement, peutGerer } from "../../donnees";

/** Seule l'asso porteuse invite ou retire une co-organisatrice. */
async function autoriser(evenementId: string) {
  await requireMember();
  const evenement = await lireEvenement(evenementId);
  if (!evenement) redirect("/evenements");
  const membre = await getCurrentMember(evenement.asso_id);
  if (!membre || !peutGerer(membre)) terminer(evenementId, true);
  return { evenement, supabase: await createClient() };
}

function terminer(evenementId: string, echec: boolean): never {
  revalidatePath(`/evenements/${evenementId}`);
  redirect(`/evenements/${evenementId}${echec ? "?coorga=echec" : ""}#coorganisation`);
}

export async function inviter(evenementId: string, f: FormData) {
  const { evenement, supabase } = await autoriser(evenementId);
  const assoId = String(f.get("asso") ?? "");
  if (!assoId || assoId === evenement.asso_id) terminer(evenementId, true);
  const { error } = await supabase.from("evenement_coorganisateurs").upsert({ evenement_id: evenementId, asso_id: assoId });
  terminer(evenementId, !!error);
}

export async function retirer(evenementId: string, assoId: string) {
  const { supabase } = await autoriser(evenementId);
  const { error } = await supabase.from("evenement_coorganisateurs").delete().eq("evenement_id", evenementId).eq("asso_id", assoId);
  terminer(evenementId, !!error);
}
