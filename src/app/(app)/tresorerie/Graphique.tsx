import { Card } from "@/components/ui";
import { euros } from "./montants";

export type Ligne = { id: string; titre: string; prevu: number; reel: number };

/** Barres prévu / réel par budget, à la même échelle. */
export function Graphique({ lignes }: { lignes: Ligne[] }) {
  const max = Math.max(1, ...lignes.flatMap((l) => [l.prevu, l.reel]));
  const barre = (nom: string, valeur: number, couleur: string) => (
    <div className="grid grid-cols-[3.5rem_1fr_6.5rem] items-center gap-2">
      <span>{nom}</span>
      <span aria-hidden className="h-4">
        <span className={`block h-full border border-brun ${couleur}`} style={{ width: `${(valeur / max) * 100}%` }} />
      </span>
      <strong className="text-right">{euros(valeur)}</strong>
    </div>
  );

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-2xl">Prévu et réel</h2>
      <ul className="flex flex-col gap-3 text-sm">
        {lignes.map((l) => (
          <li key={l.id} className="flex flex-col gap-1">
            <p className="break-words font-semibold">
              {l.titre}
              {l.reel > l.prevu && <span className="text-terracotta"> · dépassement</span>}
            </p>
            {barre("Prévu", l.prevu, "bg-sable")}
            {barre("Réel", l.reel, l.reel > l.prevu ? "bg-terracotta" : "bg-moutarde")}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Dépenses par mois sur l'année universitaire, barres à la même échelle. */
export function GraphiqueMois({ mois }: { mois: { mois: string; total: number }[] }) {
  const max = Math.max(1, ...mois.map((m) => m.total));
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-2xl">Dépenses par mois</h2>
      <ul className="flex flex-col gap-1 text-sm">
        {mois.map((m) => (
          <li key={m.mois} className="grid grid-cols-[3.5rem_1fr_6.5rem] items-center gap-2">
            <span>{m.mois}</span>
            <span aria-hidden className="h-3">
              <span className="block h-full border border-brun bg-moutarde" style={{ width: `${(m.total / max) * 100}%` }} />
            </span>
            <strong className="text-right">{euros(m.total)}</strong>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Répartition des dépenses entre budgets, en pourcentage. */
export function GraphiqueRepartition({ parts }: { parts: { titre: string; total: number; pct: number }[] }) {
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-2xl">Répartition des dépenses</h2>
      {parts.length === 0 && <p className="text-sm">Aucune dépense sur cette année.</p>}
      <ul className="flex flex-col gap-2 text-sm">
        {parts.map((p) => (
          <li key={p.titre} className="flex flex-col gap-1">
            <span className="flex justify-between gap-2">
              <span className="min-w-0 break-words font-semibold">{p.titre}</span>
              <span>{euros(p.total)} · {p.pct} %</span>
            </span>
            <span aria-hidden className="h-3">
              <span className="block h-full border border-brun bg-sauge" style={{ width: `${p.pct}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
