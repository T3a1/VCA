"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "./acces";

const texte = (f: FormData, nom: string, max = 200) => String(f.get(nom) ?? "").trim().slice(0, max) || null;

function terminer(erreur: unknown) {
  if (erreur) redirect("/partenaires?erreur=1");
  revalidatePath("/partenaires");
}

export async function ajouterPartenaire(f: FormData) {
  const { asso, ecrit } = await contexte();
  const nom = texte(f, "nom");
  if (!ecrit || !nom) return terminer(true);
  const { error } = await (await createClient()).from("partenaires").insert({
    asso_id: asso.id,
    nom,
    categorie: texte(f, "categorie"),
    contact_nom: texte(f, "contact_nom"),
    email: texte(f, "email"),
    telephone: texte(f, "telephone", 30),
  });
  terminer(error);
}

export async function noterEchange(f: FormData) {
  const { asso, ecrit } = await contexte();
  const resume = texte(f, "resume", 1000);
  if (!ecrit || !resume) return terminer(true);
  const { error } = await (await createClient()).from("partenaire_echanges").insert({
    asso_id: asso.id,
    partenaire_id: String(f.get("partenaire")),
    resume,
    ...(texte(f, "jour") ? { jour: texte(f, "jour") } : {}),
  });
  terminer(error);
}

export async function ajouterConvention(f: FormData) {
  const { asso, ecrit } = await contexte();
  const titre = texte(f, "titre");
  const echeance = texte(f, "echeance");
  if (!ecrit || !titre || !echeance) return terminer(true);
  const { error } = await (await createClient()).from("conventions").insert({
    asso_id: asso.id,
    partenaire_id: String(f.get("partenaire")),
    titre,
    echeance,
    contreparties: texte(f, "contreparties", 1000),
  });
  terminer(error);
}

/** Note une relance du jour, ou marque la convention honorée. */
export async function suivreConvention(f: FormData) {
  const { asso, ecrit } = await contexte();
  if (!ecrit) return terminer(true);
  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const { error } = await (await createClient())
    .from("conventions")
    .update(f.get("action") === "honoree" ? { honoree: true } : { relance_le: aujourdhui })
    .eq("id", String(f.get("convention")))
    .eq("asso_id", asso.id);
  terminer(error);
}
