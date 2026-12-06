import { Card } from "@/components/ui";
import type { CompteRendu } from "../redaction";

const jour = (d: string) => d.split("-").reverse().join("/");

export function VueCompteRendu({ compte }: { compte: CompteRendu }) {
  return (
    <div className="flex flex-col gap-3 break-words">
      <p className="whitespace-pre-line">{compte.resume}</p>
      <h3 className="text-xl">Décisions</h3>
      {compte.decisions.length === 0 && <p>Aucune décision notée.</p>}
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {compte.decisions.map((d, i) => (
          <li key={i}>{d}</li>
        ))}
      </ul>
      <h3 className="text-xl">Actions</h3>
      {compte.actions.length === 0 && <p>Aucune action notée.</p>}
      {compte.actions.map((a, i) => (
        <Card key={i} className="flex flex-col gap-1">
          <strong>{a.action}</strong>
          <span className="text-sm">
            {a.responsable ?? "Responsable à désigner"}
            {a.echeance && ` · pour le ${jour(a.echeance)}`}
          </span>
        </Card>
      ))}
    </div>
  );
}
