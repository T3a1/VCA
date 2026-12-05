import { askClaude } from "./claude";
import { searchChunks, type LecteurRole } from "./search";

export type MemorySource = { documentId: string; title: string; excerpt: string };
export type MemoryAnswer = { answer: string; sources: MemorySource[] };

const SYSTEM = `Tu es l'assistant de passation d'une association étudiante. Réponds en français, de façon concise,
uniquement à partir des extraits fournis. Cite les extraits utilisés avec leur numéro entre crochets, ex. [2].
Si les extraits ne contiennent pas la réponse, dis-le simplement sans inventer. Les données masquées restent masquées.`;

const SEUIL = 0.2;

/** Contrat partagé : réponse sourcée depuis la mémoire d'une asso. Serveur uniquement : `role` limite les dossiers consultés. */
export async function askMemory(assoId: string, question: string, role: LecteurRole): Promise<MemoryAnswer> {
  const chunks = (await searchChunks(assoId, question, role, 6)).filter((c) => c.similarity >= SEUIL);
  if (chunks.length === 0) {
    return { answer: "Je n'ai rien trouvé dans les documents de l'asso à ce sujet.", sources: [] };
  }

  const extraits = chunks.map((c, i) => `[${i + 1}] (${c.titre})\n${c.contenu}`).join("\n\n");
  const answer = await askClaude({
    system: SYSTEM,
    maxTokens: 800,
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
