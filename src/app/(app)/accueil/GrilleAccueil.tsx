"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { Icone } from "@/components/ui/Icone";
import { ajouter, basculer, deplacer, lireTuiles, reordonner, TUILES, type EtatTuiles, type IdTuile } from "@/lib/accueil/tuiles";
import { enregistrerAccueil, reinitialiserAccueil } from "./actions";

/** Accueil arrangeable : en mode « Personnaliser », on glisse les tuiles, on les retire avec ✕ et on en ajoute depuis la bibliothèque (+). */
export function GrilleAccueil({ tuiles, initial }: { tuiles: Record<IdTuile, ReactNode>; initial: EtatTuiles }) {
  const [etat, setEtat] = useState(initial);
  const [edition, setEdition] = useState(false);
  const [glisse, setGlisse] = useState<IdTuile | null>(null);
  const [cible, setCible] = useState<IdTuile | null>(null);
  const bibliotheque = useRef<HTMLDialogElement>(null);
  const [, demarrer] = useTransition();
  const titre = (id: IdTuile) => TUILES.find((t) => t.id === id)!.titre;
  const visibles = etat.ordre.filter((id) => !etat.masquees.includes(id));

  function appliquer(suite: EtatTuiles) {
    setEtat(suite);
    demarrer(() => enregistrerAccueil(suite.ordre, suite.masquees));
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
        {edition && (
          <>
            <button
              type="button"
              onClick={() => bibliotheque.current?.showModal()}
              className="inline-flex min-h-9 items-center gap-2 rounded-bouton border border-brun bg-papier px-3 py-1 text-sm font-semibold transition hover:bg-sable motion-safe:active:scale-95"
            >
              <Icone nom="plus" className="size-4" />
              Ajouter une tuile
            </button>
            <button
              type="button"
              onClick={() => {
                setEtat(lireTuiles(undefined));
                demarrer(() => reinitialiserAccueil());
              }}
              className="text-sm font-semibold underline"
            >
              Réinitialiser
            </button>
          </>
        )}
        <button type="button" onClick={() => setEdition((e) => !e)} aria-pressed={edition} className="text-sm font-semibold underline">
          {edition ? "Terminer" : "Personnaliser l’accueil"}
        </button>
      </div>
      {edition && <p className="mb-3 text-sm">Glisse une tuile pour la déplacer (ou Alt + ↑ ↓ au clavier), ✕ pour la retirer, « Ajouter une tuile » pour en reprendre une.</p>}

      <div className="grid items-start gap-6 lg:grid-flow-dense lg:grid-cols-3">
        {visibles.map((id) => {
          const large = TUILES.find((t) => t.id === id)!.large;
          return (
            <div
              key={id}
              draggable={edition}
              tabIndex={edition ? 0 : undefined}
              aria-label={edition ? `${titre(id)} : Alt et flèches pour déplacer` : undefined}
              onKeyDown={(e) => {
                if (!edition || !e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                e.preventDefault();
                appliquer(deplacer(etat, id, e.key === "ArrowUp" ? -1 : 1));
              }}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", id);
                e.dataTransfer.effectAllowed = "move";
                setGlisse(id);
              }}
              onDragEnd={() => {
                setGlisse(null);
                setCible(null);
              }}
              onDragOver={(e) => {
                if (!edition || !glisse) return;
                e.preventDefault();
                setCible(id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (glisse) appliquer(reordonner(etat, glisse, id));
                setGlisse(null);
                setCible(null);
              }}
              className={`relative min-w-0 transition duration-200 ${large ? "lg:col-span-2" : "lg:col-span-1"} ${
                edition ? "cursor-grab rounded-carte outline-2 outline-dashed outline-offset-4 outline-trait active:cursor-grabbing" : ""
              } ${glisse === id ? "scale-[0.97] opacity-40" : ""} ${cible === id && glisse !== id ? "outline-terracotta! scale-[1.01]" : ""}`}
            >
              {edition && (
                <button
                  type="button"
                  aria-label={`Retirer ${titre(id)}`}
                  onClick={() => appliquer(basculer(etat, id))}
                  className="absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full border border-brun bg-papier text-sm font-bold shadow-carte transition hover:bg-terracotta hover:text-papier motion-safe:active:scale-90"
                >
                  ✕
                </button>
              )}
              <div className={edition ? "pointer-events-none select-none" : ""}>{tuiles[id]}</div>
            </div>
          );
        })}
        {visibles.length === 0 && <p className="lg:col-span-3">Aucune tuile sur ton accueil : utilise « Personnaliser l’accueil » puis « Ajouter une tuile ».</p>}
      </div>

      <dialog
        ref={bibliotheque}
        aria-label="Bibliothèque de tuiles"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="mx-auto mt-[10vh] w-[min(42rem,calc(100%-1.5rem))] rounded-carte border border-brun bg-papier p-0 text-brun shadow-carte backdrop:bg-brun/60"
      >
        <div className="flex max-h-[75vh] flex-col">
          <div className="flex items-center gap-3 border-b border-brun px-4 py-3">
            <Icone nom="plus" />
            <h2 className="min-w-0 flex-1 text-xl">Bibliothèque de tuiles</h2>
            <button type="button" onClick={() => bibliotheque.current?.close()} className="rounded border border-brun px-2 text-xs font-semibold">
              Échap
            </button>
          </div>
          <ul className="grid gap-3 overflow-y-auto p-4 sm:grid-cols-2">
            {TUILES.map((t) => {
              const present = visibles.includes(t.id);
              return (
                <li key={t.id} className="flex flex-col gap-2 rounded-bouton border border-trait p-3">
                  <strong>{t.titre}</strong>
                  <p className="flex-1 text-sm">{t.description}</p>
                  <button
                    type="button"
                    disabled={present}
                    onClick={() => {
                      appliquer(ajouter(etat, t.id));
                      bibliotheque.current?.close();
                    }}
                    className="self-start rounded-bouton border border-brun bg-moutarde px-3 py-1 text-sm font-semibold transition enabled:hover:brightness-105 disabled:bg-sable disabled:opacity-60 motion-safe:enabled:active:scale-95"
                  >
                    {present ? "Déjà sur l’accueil" : "Ajouter"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </dialog>
    </>
  );
}
