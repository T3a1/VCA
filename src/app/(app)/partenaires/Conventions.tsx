import { Badge, Button, Envoyer, Input } from "@/components/ui";
import { ajouterConvention, suivreConvention } from "./actions";

export type Convention = {
  id: string;
  titre: string;
  contreparties: string | null;
  echeance: string;
  relance_le: string | null;
  honoree: boolean;
};

const date = (j: string) => new Date(j).toLocaleDateString("fr-FR", { timeZone: "UTC" });

export function Conventions({ partenaire, conventions, ecrit }: { partenaire: string; conventions: Convention[]; ecrit: boolean }) {
  const limite = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  return (
    <div className="flex flex-col gap-2">
      {[...conventions]
        .sort((a, b) => a.echeance.localeCompare(b.echeance))
        .map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 border-t border-trait/30 pt-2 text-sm">
            <span className="font-semibold">{c.titre}</span>
            <Badge ton={c.honoree ? "sauge" : c.echeance <= limite ? "terracotta" : "moutarde"}>
              {c.honoree ? "Honorée" : c.echeance <= limite ? "À relancer" : "En cours"} · {date(c.echeance)}
            </Badge>
            {c.relance_le && <span>relancé le {date(c.relance_le)}</span>}
            {c.contreparties && <p className="w-full">Contreparties : {c.contreparties}</p>}
            {ecrit && !c.honoree && (
              <form action={suivreConvention} className="flex gap-2">
                <input type="hidden" name="convention" value={c.id} />
                <Button variant="secondaire" type="submit" name="action" value="relance">Relance faite</Button>
                <Button variant="secondaire" type="submit" name="action" value="honoree">Honorée</Button>
              </form>
            )}
          </div>
        ))}
      {ecrit && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Ajouter une convention</summary>
          <form action={ajouterConvention} className="mt-2 flex flex-wrap items-end gap-2">
            <input type="hidden" name="partenaire" value={partenaire} />
            <Input id={`titre-${partenaire}`} label="Convention" name="titre" required />
            <Input id={`contre-${partenaire}`} label="Contreparties" name="contreparties" />
            <Input id={`ech-${partenaire}`} label="Échéance" name="echeance" type="date" required />
            <Envoyer>Ajouter</Envoyer>
          </form>
        </details>
      )}
    </div>
  );
}
