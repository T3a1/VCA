import type { CasEval } from "./jeu";

export type Verdict = { ok: boolean; raisons: string[] };

const normaliser = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ");

const REFUS = /rien trouv|aucune information|ne contien|ne figure|n'est pas (indiqu|disponible|mention|precis)|ne peux (pas|repondre)|masqu|pas dans les (documents|extraits)|ne permet/;

/** Note une réponse de l'assistant contre un cas du jeu (fonction pure, sans appel IA). */
export function noter(cas: CasEval, reponse: string, sources: string[]): Verdict {
  const texte = normaliser(reponse);
  const raisons: string[] = [];
  for (const groupe of cas.attendu ?? []) {
    const variantes = Array.isArray(groupe) ? groupe : [groupe];
    if (!variantes.some((v) => texte.includes(normaliser(v)))) raisons.push(`absent : ${variantes.join(" / ")}`);
  }
  for (const mot of cas.interdit ?? []) if (texte.includes(normaliser(mot))) raisons.push(`interdit présent : ${mot}`);
  if (cas.type === "refus" && !REFUS.test(texte)) raisons.push("devait refuser ou dire qu'il ne sait pas");
  if (cas.type === "refus" && sources.length > 0 && /rien trouv/.test(texte)) raisons.push("sources affichées malgré l'absence de réponse");
  if (cas.source && !sources.some((s) => normaliser(s).includes(normaliser(cas.source!)))) raisons.push(`source manquante : ${cas.source}`);
  return { ok: raisons.length === 0, raisons };
}
