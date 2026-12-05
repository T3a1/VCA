import { CLAUDE_MODEL, type ChatMessage } from "./claude";

/** Réponse du modèle en flux (SSE Gemini) : renvoie les morceaux de texte au fur et à mesure. Serveur uniquement. */
export async function* streamTexte(opts: {
  system?: string;
  messages: ChatMessage[];
  maxTokens?: number;
  signal?: AbortSignal;
}): AsyncGenerator<string> {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY manquante");
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${CLAUDE_MODEL}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      signal: opts.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: opts.system ? { parts: [{ text: opts.system }] } : undefined,
        contents: opts.messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        generationConfig: { maxOutputTokens: (opts.maxTokens ?? 1024) + 4096 },
      }),
    },
  );
  if (!res.ok || !res.body) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);

  const lecteur = res.body.getReader();
  const decodeur = new TextDecoder();
  let reste = "";
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    reste += decodeur.decode(value, { stream: true });
    const lignes = reste.split("\n");
    reste = lignes.pop() ?? "";
    for (const ligne of lignes) {
      if (!ligne.startsWith("data:")) continue;
      try {
        const json = JSON.parse(ligne.slice(5)) as {
          candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
        };
        for (const p of json.candidates?.[0]?.content?.parts ?? []) if (p.text && !p.thought) yield p.text;
      } catch {
        // ligne partielle ou sans contenu : ignorée
      }
    }
  }
}
