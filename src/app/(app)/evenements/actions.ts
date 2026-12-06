"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { analyserCreneau } from "@/lib/calendrier";
import { lireSecret } from "@/lib/extensions/serveur";
import { creerEvenementProgramme, envoyerMessage, publicationManquantes, webhookAsso } from "@/lib/discord";
import { createClient } from "@/lib/supabase/server";
import { formaterPeriode, isoVersParis, parisVersIso } from "./dates";
import { gereEvenement, lireEvenement, membreEvenement } from "./donnees";
import { copierPreparation } from "./duplication";

export type EtatCreation = {
  erreur?: "droits" | "champs" | "dates" | "enregistrement";
  alerte?: { messages: string[]; suggestion: { libelle: string; creneau: string } | null; jeton: string };
  valeurs?: Record<string, string>;
};

export async function enregistrerEvenement(_etat: EtatCreation, formData: FormData): Promise<EtatCreation> {
  const champ = (nom: string) => String(formData.get(nom) ?? "").trim();
  const valeurs = Object.fromEntries(
    ["id", "source", "asso_id", "titre", "lieu", "debut", "fin", "description"].map((n) => [n, champ(n)]),
  );
  const echec = (erreur: EtatCreation["erreur"]): EtatCreation => ({ erreur, valeurs });

  // « Utiliser ce créneau » : on remplit les dates, l'envoi suivant revérifie.
  const [nouveauDebut, nouvelleFin] = champ("appliquer").split("|");
  if (nouveauDebut && nouvelleFin) return { valeurs: { ...valeurs, debut: nouveauDebut, fin: nouvelleFin } };

  // En modification, l'asso est celle de l'événement, pas celle envoyée par le formulaire.
  const id = champ("id");
  const existant = id ? await lireEvenement(id) : null;
  if (id && !existant) return echec("droits");
  // Duplication : le nouvel événement reste dans l'asso de celui qu'on reconduit.
  const source = !id && champ("source") ? await lireEvenement(champ("source")) : null;
  if (!id && champ("source") && !source) return echec("droits");
  const assoId = existant?.asso_id ?? source?.asso_id ?? champ("asso_id");
  // Un co-organisateur modifie l'événement depuis sa propre asso.
  const membre = (existant && (await membreEvenement(existant))) || (await requireMember(assoId));
  if (!(await gereEvenement({ id: existant?.id, asso_id: assoId }))) return echec("droits");

  const titre = champ("titre");
  const debut = parisVersIso(champ("debut"));
  const fin = parisVersIso(champ("fin"));
  if (!titre || !debut || !fin) return echec("champs");
  if (fin <= debut) return echec("dates");

  // Le jeton lie la confirmation au créneau vu : si date ou lieu changent, on revérifie.
  const jeton = `${debut}|${fin}|${champ("lieu")}`;
  if (champ("confirme") !== jeton) {
    // Une panne ici ne doit pas effacer la saisie derrière un écran d'erreur.
    const analyse = await analyserCreneau(membre.espaceId, debut, fin, {
      lieu: champ("lieu") || undefined,
      excludeId: id || undefined,
    }).catch((cause) => {
      console.error(cause);
      return null;
    });
    if (!analyse) return echec("enregistrement");
    const { conflits, suggestion } = analyse;
    if (conflits.length > 0) {
      const proposition = suggestion && {
        debut: new Date(suggestion.debut).toISOString(),
        fin: new Date(suggestion.fin).toISOString(),
      };
      const libre = proposition && {
        libelle: formaterPeriode(proposition.debut, proposition.fin),
        creneau: `${isoVersParis(proposition.debut)}|${isoVersParis(proposition.fin)}`,
      };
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

  // L'événement existe déjà : un échec de copie se signale sans inviter à le recréer.
  let suite = "";
  if (source) {
    await copierPreparation(source, { id: data.id, assoId, debut }).catch((cause) => {
      console.error(cause);
      suite = "?erreur=copie";
    });
  }

  revalidatePath("/evenements");
  redirect(`/evenements/${data.id}${suite}`);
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

/** Publie sur Discord ce qui ne l'est pas encore : relancer après un échec ne crée pas de doublon. */
export async function publierSurDiscord(id: string) {
  const retour = (etat: string): never => redirect(`/evenements/${id}?discord=${etat}`);

  const evenement = await lireEvenement(id);
  if (!evenement) redirect("/evenements");
  if (!(await gereEvenement(evenement))) retour("droits");

  const infos = { ...evenement, asso: evenement.assos?.nom ?? null };
  // Webhook propre à l'asso s'il existe, sinon celui de l'environnement.
  const webhook = await webhookAsso(evenement.asso_id);
  const supabase = await createClient();
  let echec = false;
  // Discord refuse de programmer un événement déjà commencé.
  const commence = Date.parse(evenement.debut) <= Date.now();

  for (const [colonne, publier] of [
    ["discord_message_id", (e: typeof infos) => envoyerMessage(e, webhook)],
    ["discord_event_id", creerEvenementProgramme],
  ] as const) {
    if (evenement[colonne] || (commence && colonne === "discord_event_id")) continue;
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

  if (echec) retour(publicationManquantes(webhook).length ? "config" : "echec");
  revalidatePath("/evenements");
  retour(commence && !evenement.discord_event_id ? "passe" : "ok");
}

/** Publie l'annonce dans le canal Teams branché (extension du store). Le webhook ne quitte jamais le serveur. */
export async function publierSurTeams(id: string) {
  const retour = (etat: string): never => redirect(`/evenements/${id}?teams=${etat}`);

  const evenement = await lireEvenement(id);
  if (!evenement) redirect("/evenements");
  if (!(await gereEvenement(evenement))) retour("droits");

  const webhook = await lireSecret(evenement.asso_id, "teams", "webhook");
  if (!webhook) retour("config");

  const lignes = [
    `**${evenement.titre}**${evenement.assos?.nom ? ` — ${evenement.assos.nom}` : ""}`,
    formaterPeriode(evenement.debut, evenement.fin),
    evenement.lieu && `Lieu : ${evenement.lieu}`,
    evenement.description,
  ].filter(Boolean) as string[];
  try {
    const reponse = await fetch(webhook!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "message",
        attachments: [
          {
            contentType: "application/vnd.microsoft.card.adaptive",
            content: {
              type: "AdaptiveCard",
              version: "1.4",
              body: lignes.map((text) => ({ type: "TextBlock", text: text.slice(0, 1500), wrap: true })),
            },
          },
        ],
      }),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!reponse.ok) throw new Error(`Teams ${reponse.status}`);
  } catch (erreur) {
    console.error(erreur);
    retour("echec");
  }
  retour("ok");
}
