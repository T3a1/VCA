"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { donnerRetour, enregistrerQuestion } from "./retours";

/** Boutons « utile / inutile » sous une réponse terminée ; enregistre aussi la question pour le bureau. */
export function Retour({ question, reponse, trouve }: { question: string; reponse: string; trouve: boolean }) {
  const [id, setId] = useState<string | null>(null);
  const [choix, setChoix] = useState<boolean | null>(null);

  useEffect(() => {
    let annule = false;
    enregistrerQuestion(question, reponse, trouve).then((i) => !annule && setId(i));
    return () => {
      annule = true;
    };
  }, [question, reponse, trouve]);

  if (!id) return null;
  if (choix !== null) return <p className="mt-3 text-sm text-brun/70">Merci pour ton retour.</p>;
  const envoyer = (utile: boolean) => {
    setChoix(utile);
    void donnerRetour(id, utile);
  };
  return (
    <div className="mt-3 flex items-center gap-2 text-sm">
      <span className="text-brun/70">Cette réponse t'a aidé ?</span>
      <Button type="button" variant="secondaire" className="px-3 py-1" onClick={() => envoyer(true)}>Utile</Button>
      <Button type="button" variant="secondaire" className="px-3 py-1" onClick={() => envoyer(false)}>Inutile</Button>
    </div>
  );
}
