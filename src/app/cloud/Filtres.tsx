import Link from "next/link";
import { Button } from "@/components/ui";

const SELECT = "rounded-bouton border border-brun bg-papier px-3 py-2 focus:outline-2 focus:outline-moutarde";

type Option = { valeur: string; nom: string };

export function Filtres({
  assoId,
  q,
  actifs,
  champs,
}: {
  assoId: string;
  q: string;
  actifs: Record<string, string>;
  champs: { nom: string; label: string; options: Option[] }[];
}) {
  return (
    <form action="/cloud" className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="asso" value={assoId} />
      {q && <input type="hidden" name="q" value={q} />}
      {champs
        .filter((c) => c.options.length > 0)
        .map((c) => (
          <label key={c.nom} className="flex flex-col gap-1 text-sm font-semibold">
            {c.label}
            <select key={actifs[c.nom]} name={c.nom} defaultValue={actifs[c.nom]} className={SELECT}>
              <option value="">Tous</option>
              {c.options.map((o) => (
                <option key={o.valeur} value={o.valeur}>
                  {o.nom}
                </option>
              ))}
            </select>
          </label>
        ))}
      <Button variant="secondaire">Filtrer</Button>
      {Object.values(actifs).some(Boolean) && (
        <Link href={`/cloud?asso=${assoId}`} className="font-semibold underline">
          Retirer les filtres
        </Link>
      )}
    </form>
  );
}
