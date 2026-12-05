"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";

type Reconnaissance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
};

/** Dictée vocale via la reconnaissance du navigateur ; sans support (Firefox…), le champ texte reste seul. */
export function Dictee({ onTexte, disabled }: { onTexte: (texte: string) => void; disabled?: boolean }) {
  const [support, setSupport] = useState(false);
  const [ecoute, setEcoute] = useState(false);
  const [erreur, setErreur] = useState("");
  const rec = useRef<Reconnaissance | null>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Reconnaissance; webkitSpeechRecognition?: new () => Reconnaissance };
    const Classe = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Classe) return;
    setSupport(true);
    const r = new Classe();
    r.lang = "fr-FR";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => onTexte(Array.from(e.results, (res) => res[0].transcript).join(" ").trim());
    r.onend = () => setEcoute(false);
    r.onerror = (e) => {
      setEcoute(false);
      setErreur(e.error === "not-allowed" ? "Micro refusé : autorise-le dans le navigateur ou tape ta question." : "Dictée indisponible, tape ta question.");
    };
    rec.current = r;
    return () => {
      r.onresult = r.onend = r.onerror = null;
      r.stop();
    };
  }, [onTexte]);

  if (!support) return null;
  const basculer = () => {
    setErreur("");
    if (ecoute) return rec.current?.stop();
    try {
      rec.current?.start();
      setEcoute(true);
    } catch {
      setErreur("Dictée indisponible, tape ta question.");
    }
  };
  return (
    <>
      <Button type="button" variant={ecoute ? "primaire" : "secondaire"} disabled={disabled} onClick={basculer} aria-pressed={ecoute}>
        {ecoute ? "J'écoute… (stop)" : "Dicter"}
      </Button>
      {erreur && <p role="alert" className="w-full text-sm text-terracotta">{erreur}</p>}
    </>
  );
}
