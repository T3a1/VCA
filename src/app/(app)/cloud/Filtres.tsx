import Link from "next/link";
import { Button, Select } from "@/components/ui";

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
          <Select key={`${c.nom}-${actifs[c.nom]}`} id={`filtre-${c.nom}`} name={c.nom} label={c.label} defaultValue={actifs[c.nom]}>
            <option value="">Tous</option>
            {c.options.map((o) => (
              <option key={o.valeur} value={o.valeur}>
                {o.nom}
              </option>
            ))}
          </Select>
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
