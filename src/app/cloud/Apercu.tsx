import Link from "next/link";
import { Card } from "@/components/ui";

const LIMITE = 8000;

/** Texte du document tel qu'il est mémorisé, éléments masqués mis en évidence. */
export function Apercu({
  titre,
  contenu,
  masques,
  fermer,
}: {
  titre: string;
  contenu: string;
  masques: number;
  fermer: string;
}) {
  const morceaux = contenu.slice(0, LIMITE).split(/(\[[A-ZÀ-Ü ]+MASQUÉE?\])/);
  return (
    <Card ombre className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 text-xl break-words">{titre}</h3>
        <Link href={fermer} className="font-semibold underline">
          Fermer
        </Link>
      </div>
      <p className="text-sm font-semibold">
        {masques > 0
          ? `${masques} élément(s) sensible(s) masqué(s) avant mémorisation`
          : "Aucun élément sensible détecté"}
      </p>
      <pre className="max-h-96 overflow-auto font-sans text-sm break-words whitespace-pre-wrap">
        {/* La capture du split place les marqueurs aux positions impaires. */}
        {morceaux.map((morceau, i) =>
          i % 2 ? (
            <mark key={i} className="rounded bg-moutarde px-1 font-semibold text-brun">
              {morceau}
            </mark>
          ) : (
            morceau
          ),
        )}
        {contenu.length > LIMITE && "…"}
      </pre>
      {!contenu && <p>Aucun texte lisible dans ce fichier (PDF scanné ?).</p>}
    </Card>
  );
}
