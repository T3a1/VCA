"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireMember } from "@/lib/auth";
import { analyserCreneau } from "@/lib/calendrier";
import { creerEvenementProgramme, envoyerMessage, publicationManquantes } from "@/lib/discord";
import { COOKIE_ASSO, getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { formaterPeriode, parisVersIso } from "./dates";
import { gereEvenement, lireEvenement } from "./donnees";

export type EtatCreation = {
  erreur?: "droits" | "champs" | "dates" | "enregistrement";
  alerte?: { messages: string[]; suggestion: string | null; jeton: string };
  valeurs?: Record<string, string>;
};

export async function enregistrerEvenement(_etat: EtatCreation, formData: FormData): Promise<EtatCreation> {
  const champ = (nom: string) => String(formData.get(nom) ?? "").trim();
  const valeurs = Object.fromEntries(
    ["id", "asso_id", "titre", "lieu", "debut", "fin", "description"].map((n) => [n, champ(n)]),
  );
  const echec = (erreur: EtatCreation["erreur"]): EtatCreation => ({ erreur, valeurs });

  // En modification, l'asso est celle de l'événement, pas celle envoyée par le formulaire.
  const id = champ("id");
  const existant = id ? await lireEvenement(id) : null;
  if (id && !existant) return echec("droits");
  const assoId = existant?.asso_id ?? champ("asso_id");
  const membre = await requireMember(assoId);
  if (!(await gereEvenement({ asso_id: assoId }))) return echec("droits");

  const titre = champ("titre");
  const debut = parisVersIso(champ("debut"));
  const fin = parisVersIso(champ("fin"));
  if (!titre || !debut || !fin) return echec("champs");
  if (fin <= debut) return echec("dates");

  // Le jeton lie la confirmation au créneau vu : si date ou lieu changent, on revérifie.
  const jeton = `${debut}|${fin}|${champ("lieu")}`;
  if (champ("confirme") !== jeton) {
    const { conflits, suggestion } = await analyserCreneau(membre.espaceId, debut, fin, {
      lieu: champ("lieu") || undefined,
      excludeId: id || undefined,
    });
    if (conflits.length > 0) {
      const libre =
        suggestion &&
        formaterPeriode(new Date(suggestion.debut).toISOString(), new Date(suggestion.fin).toISOString());
      return { valeurs, alerte: { messages: conflits.map((c) => c.message), suggestion: libre, jeton } };
    }
  }

  const supabase = await createClient();
  const saisie = {
    titre,
    description: champ("description") || null,
    lieu: champ("lieu") || null,
    debut,
    fin,
  };
  const requete = id
    ? supabase.from("evenements").update(saisie).eq("id", id)
    : supabase
        .from("evenements")
        .insert({ ...saisie, asso_id: assoId, espace_id: membre.espaceId, created_by: membre.userId });
  const { data, error } = await requete.select("id").single();
  if (error) return echec("enregistrement");

  revalidatePath("/evenements");
  redirect(`/evenements/${data.id}`);
}

export async function supprimerEvenement(id: string, formData: FormData) {
  const evenement = await lireEvenement(id);
  if (!evenement) redirect("/evenements");
  if (!(await gereEvenement(evenement)) || formData.get("confirme") !== "on") {
    redirect(`/evenements/${id}?erreur=suppression`);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("evenements").delete().eq("id", id).select("id");
  if (error || data.length === 0) redirect(`/evenements/${id}?erreur=suppression`);
  revalidatePath("/evenements");
  redirect("/evenements");
}

/** Comme le sélecteur de /espaces, mais en restant sur les événements. */
export async function changerAsso(formData: FormData) {
  const { mesAssos } = await getContexte();
  const asso = mesAssos.find((a) => a.id === formData.get("asso"));
  if (asso) {
    (await cookies()).set(COOKIE_ASSO, asso.id, { httpOnly: true, sameSite: "lax", path: "/" });
  }
  redirect("/evenements");
}

/** Publie sur Discord ce qui ne l'est pas encore : relancer après un échec ne crée pas de doublon. */
export async function publierSurDiscord(id: string) {
  const retour = (etat: string): never => redirect(`/evenements/${id}?discord=${etat}`);

  const evenement = await lireEvenement(id);
  if (!evenement) redirect("/evenements");
  if (!(await gereEvenement(evenement))) retour("droits");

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

  retour(!echec ? "ok" : publicationManquantes().length ? "config" : "echec");
}
