"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { formaterPeriode, parisVersIso } from "@/app/(app)/evenements/dates";
import { assosGerables, membreActif } from "@/app/(app)/evenements/donnees";
import { createClient } from "@/lib/supabase/server";

const PAGE = "/calendrier/lieux";
const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim().slice(0, 200);

function terminer(echec: unknown): never {
  if (echec) redirect(`${PAGE}?erreur=1`);
  revalidatePath(PAGE);
  redirect(PAGE);
}

export async function ajouterLieu(f: FormData) {
  const membre = await membreActif();
  const nom = texte(f, "nom");
  if (!nom) terminer(true);
  const supabase = await createClient();
  const capacite = Number(texte(f, "capacite"));
  const { error } = await supabase
    .from("lieux")
    .insert({ espace_id: membre.espaceId, nom, capacite: Number.isInteger(capacite) && capacite > 0 ? capacite : null });
  terminer(error);
}

export async function annuler(id: string) {
  await membreActif();
  const supabase = await createClient();
  // La RLS réserve l'annulation au bureau de l'asso : aucune ligne supprimée sinon.
  const { data, error } = await supabase.from("reservations").delete().eq("id", id).select("id");
  terminer(error || !data?.length);
}

export type EtatReservation = { erreur?: string; valeurs?: Record<string, string> };

export async function reserver(_etat: EtatReservation, f: FormData): Promise<EtatReservation> {
  const valeurs = Object.fromEntries(["lieu_id", "asso_id", "motif", "debut", "fin"].map((n) => [n, texte(f, n)]));
  const echec = (erreur: string) => ({ erreur, valeurs });
  const membre = await membreActif();
  const assos = await assosGerables(membre);
  const debut = parisVersIso(valeurs.debut);
  const fin = parisVersIso(valeurs.fin);
  if (!assos.some((a) => a.id === valeurs.asso_id)) return echec("Tu n'as pas le droit de réserver pour cette asso.");
  if (!valeurs.motif || !debut || !fin) return echec("Le motif, le début et la fin sont obligatoires.");
  if (fin <= debut) return echec("La fin doit être après le début.");

  const supabase = await createClient();
  const { data: lieu } = await supabase.from("lieux").select("id, nom").eq("id", valeurs.lieu_id).eq("espace_id", membre.espaceId).maybeSingle();
  if (!lieu) return echec("Lieu introuvable.");

  const [reservations, evenements] = await Promise.all([
    supabase.from("reservations").select("motif, debut, fin, assos!evenements_asso_id_fkey(nom)").eq("lieu_id", lieu.id).lt("debut", fin).gt("fin", debut),
    supabase.from("evenements").select("titre, debut, fin, lieu, asso_id, assos!evenements_asso_id_fkey(nom)").eq("espace_id", membre.espaceId).lt("debut", fin).gt("fin", debut),
  ]);
  if (reservations.error || evenements.error) return echec("La vérification des conflits a échoué, réessaie.");
  const nom = (assos: unknown) => ([assos].flat()[0] as { nom?: string } | null)?.nom ?? "une asso";
  const pris = reservations.data[0];
  if (pris) return echec(`Déjà réservé par ${nom(pris.assos)} : ${pris.motif} (${formaterPeriode(pris.debut, pris.fin)}).`);
  // Un événement d'une autre asso annoncé dans ce lieu occupe aussi le créneau.
  const norme = (s: string) => s.trim().toLocaleLowerCase("fr");
  const occupe = evenements.data.find((e) => e.asso_id !== valeurs.asso_id && e.lieu && norme(e.lieu) === norme(lieu.nom));
  if (occupe) return echec(`Occupé par l'événement « ${occupe.titre} » de ${nom(occupe.assos)} (${formaterPeriode(occupe.debut, occupe.fin)}).`);

  const { error } = await supabase
    .from("reservations")
    .insert({ lieu_id: lieu.id, asso_id: valeurs.asso_id, motif: valeurs.motif, debut, fin, created_by: membre.userId });
  if (error) return echec(error.code === "23P01" ? "Ce créneau vient d'être réservé." : "La réservation a échoué, réessaie.");
  revalidatePath(PAGE);
  redirect(PAGE);
}
