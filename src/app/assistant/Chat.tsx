"use client";

import { sansMarkdown } from "@/lib/texte";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Badge, Button, Card, Input } from "@/components/ui";
import type { MemoryAnswer } from "@/lib/ai";
import { poserQuestion } from "./actions";
import { Dictee } from "./Dictee";
import { Retour } from "./Retour";

const SUGGESTIONS = [
  "Quel budget a été validé pour le gala ?",
  "Qui est le traiteur et à quel tarif ?",
  "Comment faire une demande de remboursement ?",
  "Quels sont les contacts clés à connaître ?",
];

type Echange = { question: string; reponse?: MemoryAnswer; erreur?: string };

export function Chat({ questionInitiale = "" }: { questionInitiale?: string }) {
  const [echanges, setEchanges] = useState<Echange[]>([]);
  const [question, setQuestion] = useState(questionInitiale);
  const [attente, demarrer] = useTransition();

  function envoyer(e: React.FormEvent | null, texte?: string) {
    e?.preventDefault();
    const q = (texte ?? question).trim();
    if (!q || attente) return;
    setQuestion("");
    demarrer(async () => {
      const res = await poserQuestion(
        q,
        echanges.flatMap((x) => (x.reponse ? [{ question: x.question, answer: x.reponse.answer }] : [])),
      );
      setEchanges((prev) => [
        ...prev,
        "error" in res ? { question: q, erreur: res.error } : { question: q, reponse: res },
      ]);
    });
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {echanges.length === 0 && (
        <Card>
          <p className="mb-3 font-semibold">Essaie par exemple :</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <Button key={s} type="button" variant="secondaire" disabled={attente} onClick={() => envoyer(null, s)}>
                {s}
              </Button>
            ))}
          </div>
        </Card>
      )}
      {echanges.map((x, i) => (
        <div key={i} className="flex flex-col gap-2">
          <p className="self-end rounded-carte bg-moutarde px-4 py-2 font-semibold">{x.question}</p>
          <Card ombre>
            {x.erreur ? (
              <p role="alert" className="text-terracotta">{x.erreur}</p>
            ) : (
              <>
                <p className="whitespace-pre-wrap">{sansMarkdown(x.reponse?.answer ?? "")}</p>
                <Retour question={x.question} reponse={x.reponse?.answer ?? ""} trouve={!!x.reponse?.sources.length} />
                {!!x.reponse?.sources.length && (
                  <ul className="mt-4 flex flex-col gap-2 border-t border-brun/20 pt-3">
                    {x.reponse.sources.map((s) => (
                      <li key={s.documentId} className="text-sm">
                        <Link href={`/cloud?doc=${s.documentId}`} className="underline decoration-moutarde decoration-2">
                          <Badge>{s.title}</Badge>
                        </Link>
                        <p className="mt-1 text-brun/70">{s.excerpt}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </Card>
        </div>
      ))}
      {attente && <p className="text-brun/70">L'assistant cherche dans les documents…</p>}
      <form onSubmit={(e) => envoyer(e)} className="flex items-end gap-2">
        <div className="flex-1">
          <Input
            id="question"
            label="Ta question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Quel budget a été validé pour le gala ?"
            maxLength={1000}
          />
        </div>
        <Dictee onTexte={setQuestion} disabled={attente} />
        <Button disabled={attente || !question.trim()}>Demander</Button>
        {echanges.length > 0 && (
          <Button type="button" variant="secondaire" disabled={attente} onClick={() => setEchanges([])}>
            Nouvelle conversation
          </Button>
        )}
      </form>
    </div>
  );
}
