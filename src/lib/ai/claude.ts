// Génération de texte via l'API Gemini (offre gratuite). Les noms `askClaude` sont conservés.
export const CLAUDE_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** Appel simple au modèle : renvoie le texte de la réponse. Serveur uniquement. */
export async function askClaude(opts: {
  system?: string;
  messages: ChatMessage[];
  maxTokens?: number;
}): Promise<string> {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY manquante");
  const requete = () =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${CLAUDE_MODEL}:generateContent`, {
      method: "POST",
      signal: AbortSignal.timeout(30_000),
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        systemInstruction: opts.system ? { parts: [{ text: opts.system }] } : undefined,
        contents: opts.messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        // Marge pour la réflexion interne du modèle, comptée dans le même plafond.
        generationConfig: { maxOutputTokens: (opts.maxTokens ?? 1024) + 4096 },
      }),
    });
  // Offre gratuite : débit limité et surcharges ponctuelles, on réessaie une fois.
  let res = await requete();
  if (res.status === 429 || res.status === 503) {
    await new Promise((r) => setTimeout(r, 5_000));
    res = await requete();
  }
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  };
  const texte = (json.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
  if (!texte) throw new Error("Gemini : réponse vide");
  return texte;
}
