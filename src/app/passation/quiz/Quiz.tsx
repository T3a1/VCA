"use client";

import { useState, useTransition } from "react";
import { Alerte, Badge, Button, Card } from "@/components/ui";
import type { QuestionQuiz } from "@/lib/quiz";
import { lancerQuiz } from "./actions";

/** Quiz d'un poste : les réponses restent dans le navigateur, rien n'est enregistré. */
export function Quiz({ poste, label }: { poste: string; label: string }) {
  const [questions, setQuestions] = useState<QuestionQuiz[] | null>(null);
  const [reponses, setReponses] = useState<(number | null)[]>([]);
  const [corrige, setCorrige] = useState(false);
  const [erreur, setErreur] = useState("");
  const [attente, demarrer] = useTransition();

  function lancer() {
    setErreur("");
    demarrer(async () => {
      const res = await lancerQuiz(poste);
      if ("error" in res) {
        setErreur(res.error);
        return;
      }
      setQuestions(res.questions);
      setReponses(res.questions.map(() => null));
      setCorrige(false);
    });
  }

  const score = questions ? questions.filter((q, i) => reponses[i] === q.bonne).length : 0;
  const toutRepondu = reponses.length > 0 && reponses.every((r) => r !== null);

  if (!questions)
    return (
      <Card ombre className="flex flex-col items-start gap-3">
        <p>5 questions à choix multiple tirées des fiches du poste de {label}. À la correction, tu vois la fiche d&apos;où vient chaque réponse.</p>
        <Button onClick={lancer} disabled={attente}>
          {attente ? "Préparation du quiz…" : "Lancer le quiz"}
        </Button>
        {attente && <p role="status" className="text-brun/70">L&apos;IA lit les fiches, ça prend quelques secondes.</p>}
        {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
      </Card>
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (toutRepondu) setCorrige(true);
      }}
      className="flex flex-col gap-4"
    >
      {corrige && (
        <Alerte ton={score >= Math.ceil(questions.length / 2) ? "succes" : "info"}>
          Score : {score} / {questions.length}. {score === questions.length ? "Bravo, tu connais ton poste." : "Relis les fiches citées ci-dessous, puis recommence."}
        </Alerte>
      )}
      {questions.map((q, i) => (
        <Card key={i} ombre>
          <fieldset disabled={corrige} className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">
              {i + 1}. {q.question}
            </legend>
            {q.choix.map((c, j) => {
              const bonne = corrige && j === q.bonne;
              const rate = corrige && reponses[i] === j && j !== q.bonne;
              return (
                <label
                  key={j}
                  className={`flex cursor-pointer items-start gap-2 rounded-bouton border px-3 py-2 ${bonne ? "border-sauge bg-sauge/15" : rate ? "border-terracotta bg-terracotta/10" : "border-trait/30"}`}
                >
                  <input
                    type="radio"
                    name={`q${i}`}
                    checked={reponses[i] === j}
                    onChange={() => setReponses((r) => r.map((v, k) => (k === i ? j : v)))}
                    className="mt-1"
                  />
                  <span className="min-w-0 break-words">
                    {c}
                    {bonne && <span className="ml-2 font-semibold text-sauge">Bonne réponse</span>}
                    {rate && <span className="ml-2 font-semibold text-terracotta">Ta réponse</span>}
                  </span>
                </label>
              );
            })}
          </fieldset>
          {corrige && (
            <div className="mt-3 border-t border-trait/20 pt-3 text-sm">
              {reponses[i] === q.bonne ? <Badge ton="sauge">Juste</Badge> : <Badge ton="terracotta">À revoir</Badge>}
              {q.explication && <p className="mt-2">{q.explication}</p>}
              <p className="mt-1 font-semibold">Source : {q.source}</p>
            </div>
          )}
        </Card>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        {!corrige ? (
          <Button disabled={!toutRepondu}>Corriger</Button>
        ) : (
          <Button type="button" onClick={lancer} disabled={attente}>
            {attente ? "Préparation…" : "Recommencer avec de nouvelles questions"}
          </Button>
        )}
        {!corrige && !toutRepondu && <span className="text-sm text-brun/70">Réponds aux 5 questions pour corriger.</span>}
      </div>
      {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
    </form>
  );
}
