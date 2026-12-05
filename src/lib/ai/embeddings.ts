export const EMBEDDING_MODEL = "gemini-embedding-001";
export const EMBEDDING_DIMS = 1024;
const BATCH = 50;

async function gemini(input: string[], taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY"): Promise<number[][]> {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY manquante");
  const requete = () =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:batchEmbedContents`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        requests: input.map((text) => ({
          model: `models/${EMBEDDING_MODEL}`,
          content: { parts: [{ text }] },
          taskType,
          outputDimensionality: EMBEDDING_DIMS,
        })),
      }),
    });
  // Offre gratuite : limite par minute. Sur 429, on attend et on réessaie.
  let res = await requete();
  for (let essai = 0; res.status === 429 && essai < 3; essai++) {
    await new Promise((r) => setTimeout(r, 21_000));
    res = await requete();
  }
  if (!res.ok) throw new Error(`Gemini embeddings ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as { embeddings: { values: number[] }[] };
  return json.embeddings.map((e) => e.values);
}

/** Embeddings de chunks à indexer (par lots). */
export async function embedDocuments(texts: string[]): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    out.push(...(await gemini(texts.slice(i, i + BATCH), "RETRIEVAL_DOCUMENT")));
  }
  return out;
}

/** Embedding d'une question. */
const cacheQuestions = new Map<string, number[]>();

export async function embedQuery(text: string): Promise<number[]> {
  const cle = text.trim().toLowerCase();
  const connu = cacheQuestions.get(cle);
  if (connu) return connu;
  const embedding = (await gemini([text], "RETRIEVAL_QUERY"))[0];
  if (cacheQuestions.size >= 200) cacheQuestions.delete(cacheQuestions.keys().next().value!);
  cacheQuestions.set(cle, embedding);
  return embedding;
}
