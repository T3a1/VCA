import { askMemoryStream, type EchangePrecedent } from "@/lib/ai";
import { getCurrentMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";

export const maxDuration = 60;

/** Réponse de l'assistant en flux NDJSON : {t:"delta",v} … {t:"fin",sources} ou {t:"erreur",v}. */
export async function POST(request: Request) {
  const corps = (await request.json().catch(() => null)) as { question?: string; historique?: EchangePrecedent[] } | null;
  const question = corps?.question?.trim() ?? "";
  if (!question || question.length > 1000) return Response.json({ error: "Question invalide." }, { status: 400 });
  const membre = await getCurrentMember((await getAssoActive())?.id);
  if (!membre?.assoId) return Response.json({ error: "Connecte-toi et choisis une asso." }, { status: 401 });

  const historique = (corps?.historique ?? [])
    .slice(-3)
    .map((e) => ({ question: String(e.question).slice(0, 500), answer: String(e.answer).slice(0, 1500) }));
  const encodeur = new TextEncoder();
  const flux = new ReadableStream({
    async start(controleur) {
      const ecrire = (o: object) => controleur.enqueue(encodeur.encode(`${JSON.stringify(o)}\n`));
      try {
        for await (const m of askMemoryStream(membre.assoId!, question, membre.role, historique, request.signal)) {
          ecrire(m.type === "delta" ? { t: "delta", v: m.texte } : { t: "fin", sources: m.sources });
        }
      } catch (e) {
        if (!request.signal.aborted) {
          console.error(e);
          ecrire({ t: "erreur", v: "L'assistant est indisponible, réessaie dans un instant." });
        }
      }
      controleur.close();
    },
  });
  return new Response(flux, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
