"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ecartAvec, nettoyerDetail, totalDetail } from "@/lib/caisse";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "../acces";

const UUID = /^[0-9a-f-]{36}$/i;
const texte = (f: FormData, nom: string, max: number) => String(f.get(nom) ?? "").trim().slice(0, max);

function fin(code: string): never {
  revalidatePath("/tresorerie/caisse");
  redirect(`/tresorerie/caisse?retour=${code}`);
}

export async function compter(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) fin("droits");
  const brut: Record<string, unknown> = {};
  for (const [cle, valeur] of f.entries()) if (cle.startsWith("v") && typeof valeur === "string") brut[cle.slice(1)] = valeur.trim() || 0;
  const detail = nettoyerDetail(brut);
  const supabase = await createClient();
  const total = totalDetail(detail);
  const { data: dernier } = await supabase.from("caisse_comptages").select("total").eq("asso_id", asso.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("caisse_comptages").insert({
    asso_id: asso.id,
    detail,
    total,
    ecart: ecartAvec(total, dernier ? Number(dernier.total) : null),
    motif: texte(f, "motif", 200),
    note: texte(f, "note", 1000),
  });
  fin(error ? "champs" : "compte");
}

export async function supprimerComptage(f: FormData) {
  const { asso, ecrit } = await contexte();
  const id = texte(f, "comptage", 40);
  if (!ecrit || !UUID.test(id)) fin("droits");
  const { error } = await (await createClient()).from("caisse_comptages").delete().eq("id", id).eq("asso_id", asso.id);
  fin(error ? "droits" : "supprime");
}
