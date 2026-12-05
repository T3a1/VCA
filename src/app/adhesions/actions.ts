"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { contexte, terminer } from "./commun";
import { lireCsv } from "./csv";

export async function importer(f: FormData) {
  const { asso, ecrit } = await contexte();
  const fichier = f.get("csv");
  if (!ecrit || !(fichier instanceof File) || !fichier.size || fichier.size > 500_000) return terminer(true);
  const { lignes, ignorees } = lireCsv(await fichier.text());
  if (!lignes.length) return terminer(true);
  const { error } = await (await createClient())
    .from("adherents")
    .upsert(lignes.map((l) => ({ ...l, asso_id: asso.id })), { onConflict: "asso_id,email" });
  if (error) return terminer(error);
  redirect(`/adhesions?importes=${lignes.length}&ignorees=${ignorees}`);
}

export async function basculerPaiement(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) return terminer(true);
  const { error } = await (await createClient())
    .from("adherents")
    .update({ payee: f.get("payee") === "1" })
    .eq("id", String(f.get("adherent")))
    .eq("asso_id", asso.id);
  terminer(error);
}
