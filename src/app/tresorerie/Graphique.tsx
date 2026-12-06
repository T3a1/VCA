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
        <span className={`block h-full border border-trait ${couleur}`} style={{ width: `${(valeur / max) * 100}%` }} />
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
