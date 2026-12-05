"use server";

import { createClient } from "@/lib/supabase/server";
import { contexte, terminer, texte } from "./commun";

export async function preparer(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) return terminer(true);
  const { error } = await (await createClient()).from("assemblees").insert({
    asso_id: asso.id,
    tenue_le: texte(f, "tenue_le"),
    lieu: texte(f, "lieu"),
    ordre_du_jour: texte(f, "ordre_du_jour", 3000),
    inscrits: Number(f.get("inscrits")),
    quorum_pct: Number(f.get("quorum_pct")),
  });
  terminer(error);
}

export async function suivre(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) return terminer(true);
  const presents = texte(f, "presents");
  const { error } = await (await createClient())
    .from("assemblees")
    .update({
      faits: f.getAll("faits").map(String),
      presents: presents === null ? null : Number(presents),
      decisions: texte(f, "decisions", 5000),
    })
    .eq("id", String(f.get("ag")))
    .eq("asso_id", asso.id);
  terminer(error);
}
