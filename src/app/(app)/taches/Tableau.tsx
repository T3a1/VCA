"use client";

import { useState, useTransition } from "react";
import { Alerte, Badge } from "@/components/ui";
import { deplacerTache } from "./actions";
import { STATUTS, type Statut } from "./statuts";

export type TacheTableau = { id: string; titre: string; statut: Statut; responsable: string; echeance: string | null; retard: boolean; deplacable: boolean };

const COLONNES = Object.keys(STATUTS) as Statut[];

/** Tableau en colonnes : glisser une carte d'une colonne à l'autre, ou la déplacer avec les boutons (clavier, mobile). */
export function Tableau({ initiales }: { initiales: TacheTableau[] }) {
  const [taches, setTaches] = useState(initiales);
  const [survol, setSurvol] = useState<Statut | null>(null);
  const [glisse, setGlisse] = useState<string | null>(null);
  const [erreur, setErreur] = useState(false);
  const [, demarrer] = useTransition();

  function deplacer(id: string, vers: Statut) {
    const avant = taches;
    const t = avant.find((x) => x.id === id);
    if (!t || t.statut === vers || !t.deplacable) return;
    setErreur(false);
    setTaches(avant.map((x) => (x.id === id ? { ...x, statut: vers } : x)));
    demarrer(async () => {
      if (!(await deplacerTache(id, vers))) {
        setTaches(avant);
        setErreur(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {erreur && <Alerte ton="erreur">Déplacement refusé : tu ne peux pas modifier cette tâche.</Alerte>}
      <p className="text-sm">Glisse une carte vers une autre colonne, ou utilise les flèches de la carte.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {COLONNES.map((col, ci) => {
          const liste = taches.filter((t) => t.statut === col);
          return (
            <section
              key={col}
              aria-label={`${STATUTS[col]} (${liste.length})`}
              onDragOver={(e) => {
                e.preventDefault();
                setSurvol(col);
              }}
              onDragLeave={() => setSurvol((s) => (s === col ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setSurvol(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) deplacer(id, col);
                setGlisse(null);
              }}
              className={`flex min-h-48 flex-col gap-2 rounded-carte border-2 p-3 transition-colors duration-200 ${
                survol === col ? "border-terracotta bg-moutarde/30" : "border-dashed border-trait bg-sable/40"
              }`}
            >
              <h2 className="flex items-center justify-between text-xl">
                {STATUTS[col]}
                <Badge>{liste.length}</Badge>
              </h2>
              {liste.length === 0 && <p className="text-sm opacity-70">Dépose une tâche ici.</p>}
              {liste.map((t) => (
                <article
                  key={t.id}
                  draggable={t.deplacable}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", t.id);
                    e.dataTransfer.effectAllowed = "move";
                    setGlisse(t.id);
                  }}
                  onDragEnd={() => {
                    setGlisse(null);
                    setSurvol(null);
                  }}
                  className={`entree flex flex-col gap-1 rounded-bouton border border-trait bg-papier p-3 shadow-carte transition ${
                    t.deplacable ? "cursor-grab active:cursor-grabbing" : ""
                  } ${glisse === t.id ? "scale-95 opacity-40" : ""}`}
                >
                  <strong className={`break-words ${t.statut === "fait" ? "line-through opacity-60" : ""}`}>{t.titre}</strong>
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <span>{t.responsable}</span>
                    {t.echeance && <Badge ton={t.retard ? "terracotta" : "sable"}>{t.retard ? "En retard · " : ""}{t.echeance.split("-").reverse().join("/")}</Badge>}
                  </p>
                  {t.deplacable && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={ci === 0}
                        onClick={() => deplacer(t.id, COLONNES[ci - 1])}
                        aria-label={`Déplacer « ${t.titre} » vers ${STATUTS[COLONNES[Math.max(ci - 1, 0)]]}`}
                        className="rounded-bouton border border-trait px-2 py-0.5 font-semibold enabled:hover:bg-sable disabled:opacity-30"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        disabled={ci === COLONNES.length - 1}
                        onClick={() => deplacer(t.id, COLONNES[ci + 1])}
                        aria-label={`Déplacer « ${t.titre} » vers ${STATUTS[COLONNES[Math.min(ci + 1, COLONNES.length - 1)]]}`}
                        className="rounded-bouton border border-trait px-2 py-0.5 font-semibold enabled:hover:bg-sable disabled:opacity-30"
                      >
                        →
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
