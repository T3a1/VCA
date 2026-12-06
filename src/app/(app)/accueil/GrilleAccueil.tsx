"use client";

import { useLayoutEffect, useRef, useState, useTransition, type PointerEvent as PE, type ReactNode } from "react";
import { Icone } from "@/components/ui/Icone";
import { ajouter, basculer, deplacer, largeur, lireTuiles, TUILES, type EtatTuiles, type IdTuile, type Largeur } from "@/lib/accueil/tuiles";
import { enregistrerAccueil, reinitialiserAccueil } from "./actions";

const COLONNES: Record<Largeur, string> = { 1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3" };
const LARGEURS: { n: Largeur; libelle: string }[] = [
  { n: 1, libelle: "étroite" },
  { n: 2, libelle: "moyenne" },
  { n: 3, libelle: "pleine largeur" },
];

type Prise = { id: IdTuile; x: number; y: number; dx: number; dy: number; w: number; h: number };

/**
 * Accueil arrangeable comme un tableau de bord : en mode « Personnaliser », on attrape une tuile, elle suit le pointeur
 * pendant que les autres se réarrangent en direct ; chaque tuile a sa largeur et son bouton ✕ ; « + » ouvre la bibliothèque.
 */
export function GrilleAccueil({ tuiles, initial }: { tuiles: Record<IdTuile, ReactNode>; initial: EtatTuiles }) {
  const [etat, setEtat] = useState(initial);
  const [edition, setEdition] = useState(false);
  const [prise, setPrise] = useState<Prise | null>(null);
  const [provisoire, setProvisoire] = useState<IdTuile[] | null>(null);
  const bibliotheque = useRef<HTMLDialogElement>(null);
  const noeuds = useRef(new Map<IdTuile, HTMLDivElement>());
  const avant = useRef<Map<IdTuile, DOMRect> | null>(null);
  const [, demarrer] = useTransition();
  const titre = (id: IdTuile) => TUILES.find((t) => t.id === id)!.titre;
  const visibles = etat.ordre.filter((id) => !etat.masquees.includes(id));
  const liste = provisoire ?? visibles;

  function appliquer(suite: EtatTuiles) {
    setEtat(suite);
    demarrer(() => enregistrerAccueil(suite.ordre, suite.masquees, suite.tailles));
  }

  // Les tuiles qui changent de place glissent vers leur nouvelle position au lieu de sauter.
  useLayoutEffect(() => {
    const anciennes = avant.current;
    avant.current = null;
    if (!anciennes || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [id, el] of noeuds.current) {
      const a = anciennes.get(id);
      if (!a) continue;
      const n = el.getBoundingClientRect();
      const dx = a.left - n.left;
      const dy = a.top - n.top;
      if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
  }, [provisoire]);

  function attraper(e: PE<HTMLDivElement>, id: IdTuile) {
    if (!edition || e.button !== 0 || (e.target as Element).closest("button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    setPrise({ id, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height });
    setProvisoire(visibles);
  }

  function bouger(e: PE<HTMLDivElement>) {
    if (!prise || !provisoire) return;
    setPrise({ ...prise, x: e.clientX, y: e.clientY });
    if (e.clientY < 90) window.scrollBy(0, -14);
    else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 14);
    // La tuile sous le pointeur prend la place de la tuile attrapée, les autres se décalent.
    for (const [id, el] of noeuds.current) {
      if (id === prise.id) continue;
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue;
      avant.current = new Map([...noeuds.current].map(([k, v]) => [k, v.getBoundingClientRect()]));
      setProvisoire((l) => {
        const suite = (l ?? []).filter((x) => x !== prise.id);
        suite.splice(suite.indexOf(id) + ((l ?? []).indexOf(prise.id) < (l ?? []).indexOf(id) ? 1 : 0), 0, prise.id);
        return suite;
      });
      break;
    }
  }

  function lacher() {
    if (provisoire) appliquer({ ...etat, ordre: [...provisoire, ...etat.ordre.filter((x) => !provisoire.includes(x))] });
    setPrise(null);
    setProvisoire(null);
  }

  return (
    <>
      <div className={`mb-4 flex flex-wrap items-center justify-end gap-3 rounded-carte transition-all duration-300 ${edition ? "border border-trait bg-sable/60 px-4 py-2" : ""}`}>
        {edition && <p className="mr-auto text-sm font-semibold">Mode personnalisation : attrape une tuile pour la déplacer.</p>}
        {edition && (
          <>
            <button
              type="button"
              onClick={() => bibliotheque.current?.showModal()}
              className="inline-flex min-h-9 items-center gap-2 rounded-bouton border border-brun bg-papier px-3 py-1 text-sm font-semibold transition hover:bg-moutarde/50 motion-safe:active:scale-95"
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

      <div className="grid items-start gap-6 lg:grid-flow-dense lg:grid-cols-3">
        {liste.map((id) => {
          const l = largeur(etat, id);
          const attrape = prise?.id === id;
          return (
            <div
              key={id}
              ref={(el) => {
                if (el) noeuds.current.set(id, el);
                else noeuds.current.delete(id);
              }}
              tabIndex={edition ? 0 : undefined}
              aria-label={edition ? `${titre(id)} : Alt et flèches pour déplacer` : undefined}
              onKeyDown={(e) => {
                if (!edition || !e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                e.preventDefault();
                appliquer(deplacer(etat, id, e.key === "ArrowUp" ? -1 : 1));
              }}
              onPointerDown={(e) => attraper(e, id)}
              onPointerMove={bouger}
              onPointerUp={lacher}
              onPointerCancel={lacher}
              style={edition ? { touchAction: "none" } : undefined}
              className={`relative min-w-0 ${COLONNES[l]} ${
                edition ? "cursor-grab rounded-carte outline-2 outline-offset-4 outline-dashed outline-trait transition-[outline-color] hover:outline-terracotta" : ""
              } ${attrape ? "opacity-25" : ""}`}
            >
              {edition && (
                <>
                  <div role="group" aria-label={`Largeur de ${titre(id)}`} className="absolute top-2 left-2 z-10 flex overflow-hidden rounded-full border border-brun bg-papier shadow-carte">
                    {LARGEURS.map((x) => (
                      <button
                        key={x.n}
                        type="button"
                        aria-pressed={l === x.n}
                        aria-label={`Largeur ${x.libelle}`}
                        onClick={() => appliquer({ ...etat, tailles: { ...etat.tailles, [id]: x.n } })}
                        className={`flex h-7 w-8 items-center justify-center transition ${l === x.n ? "bg-moutarde" : "hover:bg-sable"}`}
                      >
                        <span aria-hidden className="block h-2.5 rounded-sm bg-brun" style={{ width: `${x.n * 5 + 2}px` }} />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label={`Retirer ${titre(id)}`}
                    onClick={() => appliquer(basculer(etat, id))}
                    className="absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full border border-brun bg-papier text-sm font-bold shadow-carte transition hover:bg-terracotta hover:text-papier motion-safe:active:scale-90"
                  >
                    ✕
                  </button>
                </>
              )}
              <div className={edition ? "pointer-events-none select-none" : ""}>{tuiles[id]}</div>
            </div>
          );
        })}
        {liste.length === 0 && <p className="lg:col-span-3">Aucune tuile sur ton accueil : utilise « Personnaliser l’accueil » puis « Ajouter une tuile ».</p>}
      </div>

      {prise && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 rotate-1 scale-[1.02] rounded-carte opacity-95 shadow-[0_18px_40px_rgb(46_37_32/0.25)]"
          style={{ left: prise.x - prise.dx, top: prise.y - prise.dy, width: prise.w }}
        >
          {tuiles[prise.id]}
        </div>
      )}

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
