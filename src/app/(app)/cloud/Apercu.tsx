import Link from "next/link";
import { Badge } from "@/components/ui";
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
    <aside
      aria-label={`Aperçu de ${titre}`}
      className="fixed inset-y-0 right-0 z-20 flex w-full max-w-md flex-col gap-3 overflow-y-auto border-l border-trait bg-papier p-5 shadow-[-6px_0_0_rgb(59_42_32/0.15)]"
    >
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
    </aside>
  );
}
