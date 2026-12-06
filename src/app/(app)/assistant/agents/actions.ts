"use server";

import { revalidatePath } from "next/cache";
import { formaterPeriode, parisVersIso } from "@/app/(app)/evenements/dates";
import { askClaude, MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { AGENTS, agentDe, consigneAgent, parserLivrable, validerLivrable, type ActionAgentId, type Livrable } from "@/lib/agents";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { cloturer, noter } from "./journal";
import { fichePoste, ficheAsso } from "./portees";

const UUID = /^[0-9a-f-]{36}$/i;
const portee = (action: string) => AGENTS.flatMap((a) => a.actions).find((x) => x.id === action)?.portee ?? "evenement";
const ACTIONS: ActionAgentId[] = ["resume", "passation", "subvention", "billetterie", "tarifs", "post", "reunion", "retroplanning", "sponsoring"];

async function bureau() {
  const asso = await getAssoActive();
  const membre = await requireMember(asso?.id);
  const permis = !!asso && (membre.role === "bureau" || membre.role === "admin_espace");
  return { asso, membre, permis };
}

/** Étape 1 : l'agent lit l'événement et prépare un brouillon. Rien n'est écrit. */
export async function preparerLivrable(action: string, evenementId: string, consigne: string, cible = ""): Promise<{ livrable: Livrable; id: string | null } | { error: string }> {
  if (!(ACTIONS as string[]).includes(action)) return { error: "Action inconnue." };
  const genre = portee(action);
  if (genre === "evenement" && !UUID.test(evenementId)) return { error: "Choisis une action et un événement." };
  const { asso, permis } = await bureau();
  if (!asso || !permis) return { error: "Les agents sont réservés au bureau." };
  const supabase = await createClient();
  if (genre !== "evenement") {
    const base = genre === "asso" ? await ficheAsso(supabase, asso.id, asso.nom) : await fichePoste(supabase, asso.id, asso.nom, cible.trim().slice(0, 100));
    if (!base) return { error: "Poste introuvable : choisis un poste saisi dans les mandats." };
    return produire(action as ActionAgentId, `${base}${consigne.trim() ? `\n\nConsignes du bureau :\n${consigne.trim().slice(0, 800)}` : ""}`, asso.id, null);
  }
  const { data: e } = await supabase.from("evenements").select("titre, description, lieu, debut, fin").eq("id", evenementId).eq("asso_id", asso.id).maybeSingle();
  if (!e) return { error: "Événement introuvable." };
  const { data: reglages } = await supabase.from("inscription_reglages").select("ouvertes, capacite").eq("evenement_id", evenementId).maybeSingle();
  const fiche = [
    `Association : ${asso.nom}`,
    `Événement : ${e.titre}`,
    `Quand : ${formaterPeriode(e.debut, e.fin)}`,
    e.lieu ? `Lieu : ${e.lieu}` : null,
    e.description ? `Description : ${String(e.description).slice(0, 1500)}` : null,
    reglages?.capacite ? `Capacité actuelle de la billetterie : ${reglages.capacite}` : null,
    `Date du jour : ${new Date().toISOString().slice(0, 10)}`,
    consigne.trim() ? `Consignes du bureau :\n${consigne.trim().slice(0, 800)}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  return produire(action as ActionAgentId, fiche, asso.id, evenementId);
}

async function produire(action: ActionAgentId, fiche: string, assoId: string, evenementId: string | null): Promise<{ livrable: Livrable; id: string | null } | { error: string }> {
  try {
    const brut = await askClaude({ system: consigneAgent(action), maxTokens: 1500, messages: [{ role: "user", content: fiche }] });
    const livrable = parserLivrable(action, brut);
    if (livrable) return { livrable, id: await noter({ assoId, evenementId, source: "agent", action, contenu: livrable }) };
    return { error: "L'agent n'a pas produit un brouillon exploitable, reformule ta consigne." };
  } catch (err) {
    console.error("agent", err);
    return { error: err instanceof QuotaError ? MESSAGE_QUOTA : "L'agent est indisponible, réessaie dans un instant." };
  }
}

/** Étape 2 : après confirmation, le brouillon est revalidé puis écrit avec les droits du membre (RLS). */
export async function confirmerLivrable(brut: Livrable, evenementId: string, brouillonId?: string): Promise<{ ok: true; href: string; message: string } | { error: string }> {
  const livrable = validerLivrable(String(brut?.action), brut as unknown as Record<string, unknown>);
  if (!livrable || (portee(livrable.action) === "evenement" && !UUID.test(evenementId))) return { error: "Brouillon invalide." };
  const { asso, membre, permis } = await bureau();
  if (!asso || !permis || !agentDe(livrable.action)) return { error: "Les agents sont réservés au bureau." };
  const supabase = await createClient();
  if (portee(livrable.action) === "evenement") {
    const { data: e } = await supabase.from("evenements").select("id").eq("id", evenementId).eq("asso_id", asso.id).maybeSingle();
    if (!e) return { error: "Événement introuvable." };
  }
  if (livrable.action === "passation") {
    const { error } = await supabase.from("taches").insert(livrable.taches.map((t) => ({ asso_id: asso.id, titre: `Passation ${livrable.poste} : ${t.titre}`.slice(0, 200), echeance: t.echeance })));
    if (error) return { error: "Les tâches de passation n'ont pas pu être créées (droits du bureau ?)." };
    revalidatePath("/taches");
    return fini(brouillonId, "/taches", `${livrable.taches.length} tâche(s) de passation créée(s).`);
  }
  if (livrable.action === "subvention") {
    const { data, error } = await supabase
      .from("subventions")
      .insert({ asso_id: asso.id, titre: livrable.titre, organisme: livrable.organisme, montant_demande: livrable.montant, evenement_id: evenementId, notes: livrable.dossier })
      .select("id")
      .single();
    if (error) return { error: "La demande n'a pas pu être créée (module Subventions activé ? droits du bureau ?)." };
    revalidatePath("/tresorerie/subventions");
    return fini(brouillonId, `/tresorerie/subventions/${data.id}`, "Demande créée en brouillon dans Subventions.");
  }
  if (livrable.action === "tarifs") {
    const { error } = await supabase.from("billet_tarifs").insert(livrable.tarifs.map((t) => ({ evenement_id: evenementId, nom: t.nom, prix: t.prix, places: t.places })));
    if (error) return { error: "Les tarifs n'ont pas pu être créés (migration des tarifs appliquée ? droits du bureau ?)." };
    revalidatePath(`/inscription/gestion/${evenementId}`);
    return { ok: true, href: `/inscription/gestion/${evenementId}`, message: `${livrable.tarifs.length} tarif(s) ajouté(s) à la billetterie.` };
  }
  if (livrable.action === "billetterie") {
    const { error } = await supabase.from("inscription_reglages").upsert({ evenement_id: evenementId, ouvertes: true, capacite: livrable.capacite });
    if (error) return { error: "La billetterie n'a pas pu être ouverte (droits du bureau ?)." };
    revalidatePath(`/inscription/gestion/${evenementId}`);
    return fini(brouillonId, `/inscription/gestion/${evenementId}`, `Inscriptions ouvertes, ${livrable.capacite} places.`);
  }
  if (livrable.action === "reunion") {
    const debut = parisVersIso(livrable.debut);
    if (!debut) return { error: "Date de réunion invalide." };
    const { data, error } = await supabase.from("reunions").insert({ asso_id: asso.id, titre: livrable.titre, debut, lieu: livrable.lieu || null, created_by: membre.userId }).select("id").single();
    if (error) return { error: "La réunion n'a pas pu être créée (droits du bureau ?)." };
    if (livrable.points.length) await supabase.from("reunion_points").insert(livrable.points.map((p) => ({ reunion_id: data.id, titre: p.titre, minutes: p.minutes })));
    revalidatePath("/reunions");
    return fini(brouillonId, `/reunions/${data.id}`, `Réunion créée avec ${livrable.points.length} point(s).`);
  }
  if (livrable.action === "retroplanning") {
    const { error } = await supabase.from("taches").insert(livrable.taches.map((t) => ({ asso_id: asso.id, titre: t.titre, echeance: t.echeance })));
    if (error) return { error: "Les tâches n'ont pas pu être créées (droits du bureau ?)." };
    revalidatePath("/taches");
    return fini(brouillonId, "/taches", `${livrable.taches.length} tâche(s) créée(s).`);
  }
  return { error: "Ce brouillon se copie, il n'a rien à enregistrer." };
}

async function fini(id: string | undefined, href: string, message: string) {
  await cloturer(id, "confirme", { resultat: message, href });
  return { ok: true as const, href, message };
}

export async function annulerBrouillon(id: string) {
  await requireMember((await getAssoActive())?.id);
  await cloturer(id, "annule");
  revalidatePath("/assistant/agents");
}
