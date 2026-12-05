"use server";

import { askClaude, MESSAGE_QUOTA, QuotaError, searchChunks } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { POSTES } from "@/app/passation/postes";

export type QuestionQuiz = { question: string; choix: string[]; bonne: number; explication: string; source: string };

const SYSTEM = `Tu écris un quiz d'intégration pour le nouveau titulaire d'un poste d'association étudiante, UNIQUEMENT à partir des extraits fournis.
5 questions à choix multiple (4 choix chacun, un seul correct, pièges plausibles tirés du même contexte), sur des faits utiles au poste :
procédures, délais, montants, contacts, décisions. Pas de question dont la réponse n'est pas dans les extraits.
Réponds UNIQUEMENT par un tableau JSON : [{"question": string, "choix": [string, string, string, string], "bonne": 0-3, "explication": string, "extrait": numéro}].
"explication" : une phrase qui donne la bonne réponse et son contexte ; "extrait" : numéro [n] de l'extrait utilisé.`;

export async function genererQuiz(poste: string): Promise<{ questions?: QuestionQuiz[]; error?: string }> {
  const p = POSTES[poste];
  if (!p) return { error: "Poste inconnu." };
  try {
    const asso = await getAssoActive();
    const m = await requireMember(asso?.id);
    if (!m.assoId) return { error: "Choisis d'abord une asso." };
    const chunks = (await searchChunks(m.assoId, `${p.label} ${p.checklist.join(" ")}`, m.role, 8)).filter((c) => c.similarity >= 0.58);
    if (chunks.length < 2) return { error: "Pas assez de documents accessibles pour ce poste : ajoute-en dans le cloud." };
    const brut = await askClaude({
      system: SYSTEM,
      maxTokens: 1800,
      messages: [
        { role: "user", content: `Poste : ${p.label}.\n\nExtraits :\n\n${chunks.map((c, i) => `[${i + 1}] (${c.titre})\n${c.contenu}`).join("\n\n")}` },
      ],
    });
    const json = JSON.parse(brut.slice(brut.indexOf("["), brut.lastIndexOf("]") + 1)) as Record<string, unknown>[];
    const questions = json.flatMap((q): QuestionQuiz[] => {
      const choix = Array.isArray(q.choix) ? q.choix.map(String) : [];
      const bonne = Number(q.bonne);
      if (typeof q.question !== "string" || choix.length !== 4 || !Number.isInteger(bonne) || bonne < 0 || bonne > 3) return [];
      // Mélange les choix pour que la bonne réponse ne soit pas toujours à la même place.
      const ordre = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      return [{
        question: q.question,
        choix: ordre.map((i) => choix[i]),
        bonne: ordre.indexOf(bonne),
        explication: String(q.explication ?? ""),
        source: chunks[Number(q.extrait) - 1]?.titre ?? "",
      }];
    });
    return questions.length ? { questions } : { error: "Le quiz n'a pas pu être généré, réessaie." };
  } catch (e) {
    return { error: e instanceof QuotaError ? MESSAGE_QUOTA : "Le quiz est indisponible, réessaie dans un instant." };
  }
}
