"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export type Diapo = { titre: string; sous?: string; lignes?: string[]; texte?: string };

/** Présentation plein écran : flèches, espace, Début/Fin, F pour le plein écran, Échap pour quitter. */
export function Diapos({ diapos, retour }: { diapos: Diapo[]; retour: string }) {
  const routeur = useRouter();
  const [i, setI] = useState(0);
  const conteneur = useRef<HTMLDivElement>(null);
  const aller = useCallback((n: number) => setI(Math.max(0, Math.min(diapos.length - 1, n))), [diapos.length]);

  useEffect(() => {
    conteneur.current?.focus();
  }, []);

  function touche(e: React.KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const suite = ["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"];
    const avant = ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"];
    if (suite.includes(e.key)) aller(i + 1);
    else if (avant.includes(e.key)) aller(i - 1);
    else if (e.key === "Home") aller(0);
    else if (e.key === "End") aller(diapos.length - 1);
    else if (e.key === "f" || e.key === "F") {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void conteneur.current?.requestFullscreen?.().catch(() => undefined);
    } else if (e.key === "Escape") {
      if (document.fullscreenElement) void document.exitFullscreen();
      routeur.push(retour);
      return;
    } else return;
    e.preventDefault();
  }

  const d = diapos[i];
  return (
    <div
      ref={conteneur}
      role="dialog"
      aria-modal="true"
      aria-label="Présentation du guide de passation"
      tabIndex={0}
      onKeyDown={touche}
      className="fixed inset-0 z-[60] flex flex-col bg-brun text-papier focus:outline-none"
    >
      <div aria-hidden className="h-1 bg-papier/20">
        <div className="h-full bg-moutarde transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${((i + 1) / diapos.length) * 100}%` }} />
      </div>
      <div key={i} className="entree flex flex-1 flex-col justify-center gap-6 overflow-y-auto px-[8vw] py-8" aria-live="polite">
        <h1 className="font-titre text-[clamp(2rem,6vw,4.5rem)] leading-tight text-moutarde">{d.titre}</h1>
        {d.sous && <p className="text-[clamp(1.1rem,2.4vw,1.8rem)] opacity-80">{d.sous}</p>}
        {d.texte && <p className="max-w-4xl text-[clamp(1.1rem,2.2vw,1.8rem)] leading-relaxed break-words">{d.texte}</p>}
        {d.lignes && (
          <ul className="flex max-w-4xl flex-col gap-3 text-[clamp(1.1rem,2.2vw,1.8rem)]">
            {d.lignes.map((l) => (
              <li key={l} className="flex gap-3 break-words">
                <span aria-hidden className="text-moutarde">•</span>
                {l}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-papier/20 px-6 py-3 text-sm">
        <span>{i + 1} / {diapos.length}</span>
        <span className="hidden opacity-70 sm:inline">← → pour naviguer · F plein écran · Échap pour quitter</span>
        <span className="flex gap-2">
          <button type="button" onClick={() => aller(i - 1)} disabled={i === 0} className="rounded-bouton border border-papier/50 px-3 py-1 font-semibold enabled:hover:bg-papier/10 disabled:opacity-30">Précédent</button>
          <button type="button" onClick={() => aller(i + 1)} disabled={i === diapos.length - 1} className="rounded-bouton border border-papier/50 px-3 py-1 font-semibold enabled:hover:bg-papier/10 disabled:opacity-30">Suivant</button>
          <button type="button" onClick={() => routeur.push(retour)} className="rounded-bouton bg-terracotta px-3 py-1 font-semibold">Quitter</button>
        </span>
      </div>
    </div>
  );
}
