"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { MODELES_CHECKLIST } from "@/lib/passation/modeles-checklist";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "../../taches/donnees";

const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim().slice(0, 200);

/** Crée les tâches du modèle dans le module Tâches (bureau/admin), sans doublon de titre ouvert. */
export async function creerTachesChecklist(f: FormData) {
  const { assoId, gere } = await contexte();
  const poste = texte(f, "poste");
  const modele = Object.hasOwn(MODELES_CHECKLIST, poste) ? MODELES_CHECKLIST[poste] : null;
  const base = `/passation/checklist?poste=${encodeURIComponent(poste)}`;
  if (!gere || !assoId || !modele) redirect(`${base}&erreur=1`);
  const successeur = texte(f, "successeur") || null;
  const supabase = await createClient();

  // Le successeur doit être membre de l'asso (la RLS vérifie le reste à l'insertion).
  if (successeur) {
    const { data } = await supabase.from("membres").select("user_id").eq("asso_id", assoId).eq("user_id", successeur).maybeSingle();
    if (!data) redirect(`${base}&erreur=1`);
  }

  const { data: ouvertes, error: errLecture } = await supabase.from("taches").select("titre").eq("asso_id", assoId).neq("statut", "fait").limit(1000);
  if (errLecture) redirect(`${base}&erreur=1`);
  const existants = new Set((ouvertes ?? []).map((t) => t.titre.trim().toLowerCase()));

  const jour = (n: number) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const lignes = modele.etapes
    .filter((e) => !existants.has(e.titre.trim().toLowerCase()))
    .map((e) => ({ asso_id: assoId, titre: e.titre, responsable_id: successeur, echeance: jour(e.jours) }));

  if (lignes.length) {
    const { error } = await supabase.from("taches").insert(lignes);
    if (error) redirect(`${base}&erreur=1`);
  }
  revalidatePath("/taches");
  redirect(`${base}&crees=${lignes.length}&doublons=${modele.etapes.length - lignes.length}`);
}
