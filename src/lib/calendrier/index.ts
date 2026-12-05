import { createClient } from "@/lib/supabase/server";
import { motifConflit, suggererDate, messageAlerte, type Event } from "./conflits";

export * from "./conflits";

type Options = { lieu?: string | null; excludeId?: string };

const JOUR = 86_400_000;

async function chargerEvents(espaceId: string, de: Date, a: Date, excludeId?: string): Promise<Event[]> {
  const supabase = await createClient();
  let requete = supabase
    .from("evenements")
    .select("id, asso_id, espace_id, titre, lieu, debut, fin")
    .eq("espace_id", espaceId)
    .lt("debut", a.toISOString())
    .gt("fin", de.toISOString())
    .order("debut");
  if (excludeId) requete = requete.neq("id", excludeId);
  const { data, error } = await requete;
  if (error) throw new Error(`evenements: ${error.message}`);
  return data as Event[];
}

/** Événements de l'espace en conflit (même soir, ou même lieu au même moment). */
export async function checkConflicts(espaceId: string, start: Date | string, end: Date | string, options: Options = {}) {
  const debut = new Date(start);
  const fin = new Date(end);
  const events = await chargerEvents(espaceId, new Date(+debut - 2 * JOUR), new Date(+fin + 2 * JOUR), options.excludeId);
  return events.filter((e) => motifConflit(e, debut, fin, options.lieu));
}

/** Conflits, messages d'alerte et date libre proposée : prêt à afficher dans un formulaire. */
export async function analyserCreneau(espaceId: string, start: Date | string, end: Date | string, options: Options = {}) {
  const debut = new Date(start);
  const fin = new Date(end);
  const events = await chargerEvents(espaceId, new Date(+debut - 2 * JOUR), new Date(+fin + 60 * JOUR), options.excludeId);
  const conflits = events.flatMap((event) => {
    const motif = motifConflit(event, debut, fin, options.lieu);
    return motif ? [{ event, motif, message: messageAlerte(event, motif) }] : [];
  });
  return { conflits, suggestion: conflits.length ? suggererDate(events, debut, fin, options.lieu) : null };
}
