import { askClaude } from "@/lib/ai";
import { createClient } from "@/lib/supabase/server";

export type Decision = { date: string; texte: string; documentId: string; documentTitre: string };

const SYSTEM = `Tu extrais les décisions prises par une association étudiante à partir d'un compte rendu.
Une décision = un choix acté (vote, validation, engagement, changement de règle), pas un simple constat.
Réponds UNIQUEMENT par un tableau JSON : [{"texte": string}], une phrase claire par décision, avec les chiffres et noms du texte.
N'invente rien. Tableau vide s'il n'y a aucune décision.`;

const cache = new Map<string, { jusqua: number; valeur: Decision[] }>();

/** Décisions de l'asso, extraites par l'IA des comptes rendus lisibles par le membre (droits RLS), triées par date. */
export async function extraireDecisions(assoId: string): Promise<Decision[]> {
  const enCache = cache.get(assoId);
  if (enCache && enCache.jusqua > Date.now()) return enCache.valeur;

  const supabase = await createClient();
  const { data } = await supabase
    .from("documents")
    .select("id, titre, contenu, date_doc")
    .eq("asso_id", assoId)
    .or("titre.ilike.%CR%,titre.ilike.%compte%rendu%,titre.ilike.%AG%")
    .not("contenu", "is", null)
    .order("date_doc", { ascending: false })
    .limit(8);

  const lots = await Promise.allSettled(
    (data ?? []).map(async (d) => {
      const brut = await askClaude({
        system: SYSTEM,
        maxTokens: 700,
        messages: [{ role: "user", content: `Titre : ${d.titre}\n\n${(d.contenu ?? "").slice(0, 5000)}` }],
      });
      const json = JSON.parse(brut.slice(brut.indexOf("["), brut.lastIndexOf("]") + 1)) as { texte?: unknown }[];
      return json
        .filter((x) => typeof x.texte === "string" && x.texte.trim())
        .map((x): Decision => ({ date: d.date_doc ?? "", texte: String(x.texte).trim(), documentId: d.id, documentTitre: d.titre }));
    }),
  );
  // Une extraction illisible ne doit pas masquer les autres ; si tout échoue on remonte l'erreur.
  const echecs = lots.filter((l) => l.status === "rejected");
  if (echecs.length > 0 && echecs.length === lots.length) throw (echecs[0] as PromiseRejectedResult).reason;

  const valeur = lots
    .flatMap((l) => (l.status === "fulfilled" ? l.value : []))
    .sort((a, b) => b.date.localeCompare(a.date));
  cache.set(assoId, { jusqua: Date.now() + 30 * 60_000, valeur });
  return valeur;
}
