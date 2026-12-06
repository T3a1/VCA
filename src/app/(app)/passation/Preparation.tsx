import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import type { Preparation as Prep } from "@/lib/passation/preparation";

/** Jauge de préparation (0-100 %) et liste de ce qui reste à faire. */
export function Preparation({ prep, finMandat }: { prep: Prep; finMandat?: number }) {
  const aFaire = prep.criteres.filter((c) => c.action);
  return (
    <Card ombre>
      <h2 className="mb-3 text-2xl">Préparation de la passation</h2>
      <div
        role="progressbar"
        aria-label="Score de préparation de la passation"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={prep.score}
        aria-valuetext={`${prep.score} %`}
        className="h-4 overflow-hidden rounded-full border border-trait bg-papier"
      >
        <span className="block h-full bg-sauge transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${prep.score}%` }} />
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-2 font-semibold">
        {prep.score} % prêt
        {finMandat !== undefined && (
          <Link href="/passation/mandat">
            <Badge ton="moutarde">{finMandat === 0 ? "Un mandat se termine aujourd'hui" : `Un mandat se termine dans ${finMandat} j`}</Badge>
          </Link>
        )}
      </p>
      <h3 className="mb-2 mt-4 text-xl">À faire pour être prêt</h3>
      {aFaire.length === 0 ? (
        <p>Tout est en place : tu peux passer la main sereinement.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {aFaire.map((c) => (
            <li key={c.cle} className="flex flex-wrap items-center gap-2">
              <Badge ton="sable">{c.titre}</Badge>
              <span>{c.action}</span>
              <Link href={c.href} className="font-semibold text-terracotta underline">{c.lien}</Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
