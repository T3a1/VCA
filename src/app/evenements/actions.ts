"use server";

import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parisVersIso } from "./dates";
import { assosGerables } from "./donnees";

export async function creerEvenement(formData: FormData) {
  const champ = (nom: string) => String(formData.get(nom) ?? "").trim();
  const echec = (code: string): never => redirect(`/evenements/nouveau?erreur=${code}`);

  const membre = await requireMember();
  const assos = await assosGerables(membre);
  const assoId = champ("asso_id");
  if (!assos.some((a) => a.id === assoId)) echec("droits");

  const titre = champ("titre");
  const debut = parisVersIso(champ("debut"));
  const fin = parisVersIso(champ("fin"));
  if (!titre || !debut || !fin) echec("champs");
  if (fin! <= debut!) echec("dates");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("evenements")
    .insert({
      asso_id: assoId,
      espace_id: membre.espaceId,
      titre,
      description: champ("description") || null,
      lieu: champ("lieu") || null,
      debut,
      fin,
      created_by: membre.userId,
    })
    .select("id")
    .single();
  if (error) echec("enregistrement");

  redirect(`/evenements/${data!.id}`);
}
