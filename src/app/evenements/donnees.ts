import { createClient } from "@/lib/supabase/server";
import { getCurrentMember, requireMember, type CurrentMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";

export type Evenement = {
  id: string;
  titre: string;
  description: string | null;
  lieu: string | null;
  debut: string;
  fin: string;
  publie_le: string | null;
  asso_id: string;
  discord_message_id: string | null;
  discord_event_id: string | null;
  assos: { nom: string } | null;
};

const COLONNES = "id, titre, description, lieu, debut, fin, publie_le, asso_id, discord_message_id, discord_event_id, assos(nom)";

export const peutGerer = (membre: CurrentMember) =>
  membre.role === "bureau" || membre.role === "admin_espace";

export async function listerEvenements(espaceId: string): Promise<Evenement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("evenements")
    .select(COLONNES)
    .eq("espace_id", espaceId)
    .order("debut");
  if (error) throw new Error(`evenements: ${error.message}`);
  return data as unknown as Evenement[];
}

export async function lireEvenement(id: string): Promise<Evenement | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("evenements").select(COLONNES).eq("id", id).maybeSingle();
  return data as unknown as Evenement | null;
}

/** Assos pour lesquelles le membre peut créer un événement. */
export async function assosGerables(membre: CurrentMember): Promise<{ id: string; nom: string }[]> {
  if (!peutGerer(membre)) return [];
  const supabase = await createClient();
  let requete = supabase.from("assos").select("id, nom").eq("espace_id", membre.espaceId);
  if (membre.role !== "admin_espace") requete = requete.eq("id", membre.assoId!);
  const { data, error } = await requete.order("nom");
  if (error) throw new Error(`assos: ${error.message}`);
  return data;
}

/** Membre connecté, dans l'asso choisie dans le sélecteur. */
export async function membreActif() {
  return requireMember((await getAssoActive())?.id);
}

/** Droit de gestion jugé sur l'asso de l'événement, quelle que soit l'asso active. */
export async function gereEvenement(e: { asso_id: string }): Promise<boolean> {
  const membre = await getCurrentMember(e.asso_id);
  return !!membre && peutGerer(membre);
}
