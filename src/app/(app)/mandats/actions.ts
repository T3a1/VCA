"use server";

import { createClient } from "@/lib/supabase/server";
import { contexte, terminer, texte } from "./commun";

export async function ajouterMandat(f: FormData) {
  const { asso, ecrit } = await contexte();
  const poste = texte(f, "poste");
  const personne = texte(f, "personne");
  const debut = texte(f, "debut");
  if (!ecrit || !poste || !personne || !debut) return terminer(true);
  const { error } = await (await createClient())
    .from("mandats")
    .insert({ asso_id: asso.id, poste, personne, debut, fin: texte(f, "fin") });
  terminer(error);
}

export async function fixerElection(f: FormData) {
  const { asso, ecrit } = await contexte();
  const prevue_le = texte(f, "prevue_le");
  if (!ecrit || !prevue_le) return terminer(true);
  const { error } = await (await createClient()).from("elections").upsert({ asso_id: asso.id, prevue_le });
  terminer(error);
}
