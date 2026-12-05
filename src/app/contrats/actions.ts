"use server";

import { createClient } from "@/lib/supabase/server";
import { contexte, terminer, texte } from "./commun";

export async function ajouterContrat(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) return terminer(true);
  const { error } = await (await createClient()).from("contrats").insert({
    asso_id: asso.id,
    intitule: texte(f, "intitule"),
    fournisseur: texte(f, "fournisseur"),
    echeance: texte(f, "echeance"),
    preavis_jours: Number(f.get("preavis_jours")),
  });
  terminer(error);
}

export async function renouveler(f: FormData) {
  const { asso, ecrit } = await contexte();
  const echeance = texte(f, "echeance");
  if (!ecrit || !echeance) return terminer(true);
  const { error } = await (await createClient())
    .from("contrats")
    .update({ echeance })
    .eq("id", String(f.get("contrat")))
    .eq("asso_id", asso.id);
  terminer(error);
}
