import { askClaude } from "./claude";
import { searchChunks } from "./search";

export type MemorySource = { documentId: string; title: string; excerpt: string };
export type MemoryAnswer = { answer: string; sources: MemorySource[] };

const SYSTEM = `Tu es l'assistant de passation d'une association étudiante. Réponds en français, de façon concise
(3-6 phrases ou une courte liste), uniquement à partir des extraits fournis. Va droit au but : chiffres, dates, noms,
étapes concrètes d'abord. Cite chaque information avec le numéro de l'extrait entre crochets, ex. [2].
Si les extraits répondent en partie, donne ce qui est connu et précise ce qui manque. Si rien ne répond, dis-le
simplement sans inventer. Ne recopie jamais de mot de passe ou d'IBAN : les données masquées restent masquées.`;

const SEUIL = 0.15;
const NB_CHUNKS = 8;

/** Contrat partagé : réponse sourcée depuis la mémoire d'une asso. Serveur uniquement (vérifier les droits avant). */
export async function askMemory(assoId: string, question: string): Promise<MemoryAnswer> {
  const chunks = (await searchChunks(assoId, question, NB_CHUNKS)).filter((c) => c.similarity >= SEUIL);
  if (chunks.length === 0) {
    return { answer: "Je n'ai rien trouvé dans les documents de l'asso à ce sujet.", sources: [] };
  }

  const extraits = chunks.map((c, i) => `[${i + 1}] (${c.titre})\n${c.contenu}`).join("\n\n");
  const answer = await askClaude({
    system: SYSTEM,
    maxTokens: 700,
    messages: [{ role: "user", content: `Question : ${question}\n\nExtraits :\n\n${extraits}` }],
  });

  const cites = new Set([...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]) - 1));
  const utilises = chunks.filter((_, i) => cites.has(i));
  const sources = (utilises.length > 0 ? utilises : chunks).map((c) => ({
    documentId: c.document_id,
    title: c.titre,
    excerpt: c.contenu.length > 220 ? `${c.contenu.slice(0, 220)}…` : c.contenu,
  }));

  return { answer, sources };
}
