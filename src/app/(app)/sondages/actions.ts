"use server";

import { createClient } from "@/lib/supabase/server";
import { contexte, terminer, texte } from "./commun";

export async function creerSondage(f: FormData) {
  const { asso, ecrit } = await contexte();
  const question = texte(f, "question");
  const options = [...new Set((texte(f, "options", 1000) ?? "").split("\n").map((o) => o.trim()).filter(Boolean))];
  if (!ecrit || !question || options.length < 2 || options.length > 10) return terminer(true);
  const { error } = await (await createClient()).from("sondages").insert({ asso_id: asso.id, question, options });
  terminer(error);
}

export async function voter(f: FormData) {
  const { userId } = await contexte();
  const { error } = await (await createClient())
    .from("votes")
    .upsert({ sondage_id: String(f.get("sondage")), user_id: userId, choix: Number(f.get("choix")) });
  terminer(error);
}
