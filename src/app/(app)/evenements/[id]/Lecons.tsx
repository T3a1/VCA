import Link from "next/link";
import { Card } from "@/components/ui";
import { formaterPeriode } from "../dates";
import type { Evenement } from "../donnees";
import { chargerEditions } from "../lecons";
import { LeconsSynthese } from "./LeconsSynthese";

/** Leçons des éditions précédentes (même asso, titre proche). Rien ne s'affiche s'il n'y en a pas. */
export async function Lecons({ evenement }: { evenement: Evenement }) {
  const editions = await chargerEditions(evenement);
  if (editions.length === 0) return null;
  const avecBilan = editions.filter((e) => e.bilan);

  return (
    <section aria-labelledby="lecons" className="flex flex-col gap-3">
      <h2 id="lecons" className="text-2xl text-terracotta">
        Leçons des éditions précédentes
      </h2>
      <Card className="flex flex-col gap-3">
        <ul className="flex flex-col gap-1">
          {editions.map((e) => {
            const n = avecBilan.indexOf(e) + 1;
            return (
              <li key={e.id}>
                {e.bilan && <strong>[E{n}] </strong>}
                <Link href={`/evenements/${e.id}/bilan`} className="font-semibold text-terracotta underline">
                  {e.titre}
                </Link>{" "}
                ({formaterPeriode(e.debut, e.debut)}){!e.bilan && " — aucun bilan enregistré"}
              </li>
            );
          })}
        </ul>
        {avecBilan.length > 0 ? (
          <LeconsSynthese evenementId={evenement.id} />
        ) : (
          <p>Rédige le bilan de ces éditions pour retrouver ici ce qui a marché et ce qu&apos;il faut éviter.</p>
        )}
      </Card>
    </section>
  );
}
