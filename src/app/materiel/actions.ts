"use server";

import { createClient } from "@/lib/supabase/server";
import { aujourdhui, contexte, terminer, texte } from "./commun";

export async function ajouterMateriel(f: FormData) {
  const { asso, ecrit } = await contexte();
  const nom = texte(f, "nom");
  const quantite = Number(f.get("quantite"));
  if (!ecrit || !nom || !Number.isInteger(quantite) || quantite < 1) return terminer(true);
  const { error } = await (await createClient()).from("materiels").insert({ asso_id: asso.id, nom, quantite });
  terminer(error);
}

export async function preter(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) return terminer(true);
  const { error } = await (await createClient()).from("prets").insert({
    asso_id: asso.id,
    materiel_id: String(f.get("materiel")),
    emprunteur_id: String(f.get("emprunteur")),
    quantite: Number(f.get("quantite")),
    retour_prevu: texte(f, "retour_prevu"),
  });
  terminer(error);
}

export async function rendre(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) return terminer(true);
  const { error } = await (await createClient())
    .from("prets")
    .update({ rendu_le: aujourdhui() })
    .eq("id", String(f.get("pret")))
    .eq("asso_id", asso.id);
  terminer(error);
}
