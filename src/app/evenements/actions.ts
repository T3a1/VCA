"use server";

import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { creerEvenementProgramme, envoyerMessage } from "@/lib/discord";
import { createClient } from "@/lib/supabase/server";
import { parisVersIso } from "./dates";
import { assosGerables, lireEvenement } from "./donnees";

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

/** Publie sur Discord ce qui ne l'est pas encore : relancer après un échec ne crée pas de doublon. */
export async function publierSurDiscord(id: string) {
  const retour = (etat: string): never => redirect(`/evenements/${id}?discord=${etat}`);

  const membre = await requireMember();
  const evenement = await lireEvenement(id);
  if (!evenement) redirect("/evenements");
  const assos = await assosGerables(membre);
  if (!assos.some((a) => a.id === evenement.asso_id)) retour("droits");

  const infos = { ...evenement, asso: evenement.assos?.nom ?? null };
  const supabase = await createClient();
  let echec = false;

  for (const [colonne, publier] of [
    ["discord_message_id", envoyerMessage],
    ["discord_event_id", creerEvenementProgramme],
  ] as const) {
    if (evenement[colonne]) continue;
    try {
      const discordId = await publier(infos);
      const { error } = await supabase
        .from("evenements")
        .update({ [colonne]: discordId, publie_le: new Date().toISOString() })
        .eq("id", id);
      if (error) throw new Error(`evenements: ${error.message}`);
    } catch (erreur) {
      console.error(erreur);
      echec = true;
    }
  }

  retour(echec ? "echec" : "ok");
}
