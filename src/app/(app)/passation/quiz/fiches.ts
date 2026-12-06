import type { SupabaseClient } from "@supabase/supabase-js";
import type { FicheQuiz } from "@/lib/quiz";
import { schemaAbsent } from "@/lib/supabase/absent";
import { POSTES } from "../postes";

/** Mot qui fait reconnaître un poste dans le titre ou le texte d'une fiche du wiki. */
const MOTS: Record<string, string> = { president: "président", tresorier: "trésorier", secretaire: "secrétaire", respo_event: "événement" };

const MAX_WIKI = 4;

/**
 * Fiches sur lesquelles interroger : fiche de poste et infos à transmettre de la dernière passation du poste,
 * plus les fiches du wiki qui parlent du poste. Liste vide si le poste n'a rien d'écrit.
 */
export async function fichesDuPoste(supabase: SupabaseClient, assoId: string, poste: string): Promise<FicheQuiz[]> {
  const label = POSTES[poste]?.label;
  if (!label) return [];
  const fiches: FicheQuiz[] = [];

  const { data: passations, error } = await supabase
    .from("passations")
    .select("fiche_poste, infos_a_transmettre")
    .eq("asso_id", assoId)
    .eq("poste", poste)
    .order("created_at", { ascending: false })
    .limit(5);
  if (error && !schemaAbsent(error)) throw new Error(`quiz: ${error.message}`);
  const fiche = passations?.find((p) => p.fiche_poste?.trim());
  if (fiche?.fiche_poste) fiches.push({ titre: `Fiche de poste — ${label}`, contenu: fiche.fiche_poste });
  const infos = passations?.find((p) => p.infos_a_transmettre?.trim());
  if (infos?.infos_a_transmettre) fiches.push({ titre: `À transmettre — ${label}`, contenu: infos.infos_a_transmettre });

  const mot = MOTS[poste];
  if (mot) {
    const { data: wiki, error: errWiki } = await supabase
      .from("wiki_fiches")
      .select("titre, contenu")
      .eq("asso_id", assoId)
      .or(`titre.ilike.%${mot}%,contenu.ilike.%${mot}%`)
      .order("updated_at", { ascending: false })
      .limit(MAX_WIKI);
    if (errWiki && !schemaAbsent(errWiki)) throw new Error(`quiz: ${errWiki.message}`);
    for (const w of wiki ?? []) if (w.contenu?.trim()) fiches.push({ titre: `Fiche wiki — ${w.titre}`, contenu: w.contenu });
  }
  return fiches;
}
