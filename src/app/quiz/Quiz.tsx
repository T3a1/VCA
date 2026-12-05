"use client";

import { useState, useTransition } from "react";
import { Badge, Button, Card } from "@/components/ui";
import { POSTES } from "@/app/passation/postes";
import { genererQuiz, type QuestionQuiz } from "./actions";

export function Quiz() {
  const [poste, setPoste] = useState("tresorier");
  const [questions, setQuestions] = useState<QuestionQuiz[]>([]);
  const [reponses, setReponses] = useState<(number | null)[]>([]);
  const [erreur, setErreur] = useState("");
  const [attente, demarrer] = useTransition();
  const repondues = reponses.filter((r) => r !== null).length;
  const score = questions.filter((q, i) => reponses[i] === q.bonne).length;

  function lancer() {
    setErreur("");
    demarrer(async () => {
      const res = await genererQuiz(poste);
      if (res.error || !res.questions) return setErreur(res.error ?? "Quiz indisponible.");
      setQuestions(res.questions);
      setReponses(res.questions.map(() => null));
    });
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Poste
          <select value={poste} onChange={(e) => setPoste(e.target.value)} className="rounded-bouton border border-brun bg-papier px-3 py-2 font-normal">
            {Object.entries(POSTES).map(([cle, p]) => <option key={cle} value={cle}>{p.label}</option>)}
          </select>
        </label>
        <Button disabled={attente} onClick={lancer}>{attente ? "Génération du quiz…" : questions.length ? "Nouveau quiz" : "Générer le quiz"}</Button>
      </div>
      {erreur && <p role="alert" className="text-terracotta">{erreur}</p>}
      {questions.map((q, i) => {
        const choisi = reponses[i];
        return (
          <Card key={i} ombre>
            <p className="mb-3 font-semibold">{i + 1}. {q.question}</p>
            <div className="flex flex-col gap-2">
              {q.choix.map((c, j) => {
                const etat = choisi === null ? "" : j === q.bonne ? "bg-sauge/30" : j === choisi ? "bg-terracotta/20" : "";
                return (
                  <button
                    key={j}
                    type="button"
                    disabled={choisi !== null}
                    onClick={() => setReponses((r) => r.map((x, k) => (k === i ? j : x)))}
                    className={`rounded-bouton border border-brun px-3 py-2 text-left ${etat} ${choisi === null ? "hover:bg-sable" : ""}`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            {choisi !== null && (
              <p className="mt-3 text-sm">
                <strong>{choisi === q.bonne ? "Bien vu. " : "Pas tout à fait. "}</strong>
                {q.explication} {q.source && <Badge ton="sable">{q.source}</Badge>}
              </p>
            )}
          </Card>
        );
      })}
      {questions.length > 0 && repondues === questions.length && (
        <Card>
          <p className="text-xl font-semibold">Score : {score}/{questions.length}</p>
          <p className="text-brun/70">{score === questions.length ? "Tu connais ton poste sur le bout des doigts." : "Relis les fiches du wiki sur les points manqués."}</p>
        </Card>
      )}
    </div>
  );
}
