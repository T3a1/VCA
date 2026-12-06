import { Button, Envoyer } from "@/components/ui";
import { supprimerDepense, voirJustificatif } from "./actions";
import { euros } from "./montants";

export type Depense = {
  id: string;
  budget_id: string | null;
  libelle: string;
  montant: number;
  date_depense: string;
  justificatif_path: string | null;
};

export function Depenses({ depenses, ecrit }: { depenses: Depense[]; ecrit: boolean }) {
  if (depenses.length === 0) return <p className="text-sm">Aucune dépense.</p>;
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {depenses.map((d) => (
        <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-sable pt-2">
          <span className="min-w-0 break-words">
            {new Date(d.date_depense).toLocaleDateString("fr-FR", { timeZone: "UTC" })} · {d.libelle} ·{" "}
            <strong>{euros(d.montant)}</strong>
          </span>
          <span className="flex flex-wrap items-center gap-3">
            {d.justificatif_path ? (
              <form action={voirJustificatif}>
                <input type="hidden" name="depense" value={d.id} />
                <Button variant="secondaire">Justificatif</Button>
              </form>
            ) : (
              <span className="text-terracotta">Sans justificatif</span>
            )}
            {ecrit && (
              <details>
                <summary className="cursor-pointer font-semibold underline">Supprimer</summary>
                <form action={supprimerDepense} className="mt-2">
                  <input type="hidden" name="depense" value={d.id} />
                  <Envoyer enCours="Suppression…">Confirmer la suppression</Envoyer>
                </form>
              </details>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
