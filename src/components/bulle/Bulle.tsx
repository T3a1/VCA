"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, Icone } from "@/components/ui";

/** Questions proposées selon l'écran : la première règle dont le préfixe correspond l'emporte. */
const PAR_ECRAN: [string, string[]][] = [
  ["/tresorerie", ["Quel budget a été validé pour le gala ?", "Comment faire une demande de remboursement ?"]],
  ["/evenements", ["Quelles sont les étapes pour organiser le gala ?", "Qui est le traiteur et à quel tarif ?"]],
  ["/passation", ["Que doit savoir mon successeur ?", "Quelles démarches faire en fin de mandat ?"]],
  ["/cloud", ["Quels documents parlent du traiteur ?", "Où trouver le dernier compte rendu d'AG ?"]],
  ["/calendrier", ["Quelles échéances administratives arrivent ?", "Quand déclarer le nouveau bureau ?"]],
  ["/wiki", ["Quelles procédures sont documentées ?", "Quels sont les contacts clés ?"]],
];
const PAR_DEFAUT = ["Quels sont les contacts clés à connaître ?", "Que dois-je faire en priorité cette semaine ?"];

/** Bulle d'aide flottante : propose des questions adaptées à la page et ouvre l'assistant avec la question prête. */
export function Bulle() {
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => setOuvert(false), [chemin]);
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOuvert(false);
        bouton.current?.focus();
      }
    };
    window.addEventListener("keydown", fermer);
    return () => window.removeEventListener("keydown", fermer);
  }, [ouvert]);

  if (chemin === "/assistant" || chemin.startsWith("/assistant/")) return null;
  const questions = PAR_ECRAN.find(([p]) => chemin === p || chemin.startsWith(`${p}/`))?.[1] ?? PAR_DEFAUT;

  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40 md:bottom-4 flex flex-col items-end gap-2 print:hidden">
      {ouvert && (
        <div
          id="bulle-assistant"
          role="dialog"
          aria-label="Poser une question à l'assistant"
          className="starting:translate-y-2 starting:opacity-0 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-carte border border-trait bg-papier p-4 shadow-carte transition-all duration-200 motion-reduce:transition-none"
        >
          <p className="font-semibold">Une question sur cette page ?</p>
          {questions.map((q) => (
            <Link
              key={q}
              href={`/assistant?q=${encodeURIComponent(q)}`}
              className="rounded-bouton border border-trait px-3 py-2 text-sm font-semibold hover:bg-sable"
            >
              {q}
            </Link>
          ))}
          <Link href="/assistant" className="text-sm font-semibold text-terracotta underline">
            Poser une autre question
          </Link>
        </div>
      )}
      <Button
        ref={bouton}
        type="button"
        aria-expanded={ouvert}
        aria-controls="bulle-assistant"
        aria-label="Assistant"
        onClick={() => setOuvert((o) => !o)}
        className="size-12 rounded-full p-0"
      >
        <Icone nom="message" className="size-6" />
      </Button>
    </div>
  );
}
