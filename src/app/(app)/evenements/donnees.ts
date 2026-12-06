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

const COLONNES = "id, titre, description, lieu, debut, fin, publie_le, asso_id, discord_message_id, discord_event_id, assos!evenements_asso_id_fkey(nom)";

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

/** Asso porteuse puis co-organisatrices (table absente avant la migration : porteuse seule). */
export async function assosDeLEvenement(e: { id?: string; asso_id: string }): Promise<string[]> {
  if (!e.id) return [e.asso_id];
  const { data } = await (await createClient()).from("evenement_coorganisateurs").select("asso_id").eq("evenement_id", e.id);
  return [e.asso_id, ...(data ?? []).map((c) => c.asso_id as string)];
}

/** Membre connecté dans l'une des assos de l'événement, la porteuse d'abord. */
export async function membreEvenement(e: { id?: string; asso_id: string }): Promise<CurrentMember | null> {
  for (const asso of await assosDeLEvenement(e)) {
    const membre = await getCurrentMember(asso);
    if (membre) return membre;
  }
  return null;
}

/** Droit de gestion : bureau de l'asso porteuse ou d'une co-organisatrice, quelle que soit l'asso active. */
export async function gereEvenement(e: { id?: string; asso_id: string }): Promise<boolean> {
  for (const asso of await assosDeLEvenement(e)) {
    const membre = await getCurrentMember(asso);
    if (membre && peutGerer(membre)) return true;
  }
  return false;
}
