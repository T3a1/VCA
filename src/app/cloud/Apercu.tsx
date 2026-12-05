import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { rapportMasques } from "@/lib/cloud/masking";
import { TexteMasque } from "./TexteMasque";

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
      {masques > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Rapport de masquage">
          {rapportMasques(contenu).map(({ libelle, nombre }) => (
            <li key={libelle}>
              <Badge>
                {libelle} : {nombre}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <TexteMasque texte={contenu.slice(0, LIMITE)} tronque={contenu.length > LIMITE} />
      {!contenu && <p>Aucun texte lisible dans ce fichier (PDF scanné ?).</p>}
    </Card>
  );
}
