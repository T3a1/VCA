import { Alerte, Badge, Button, Card, Input, Select } from "@/components/ui";
import { assosDeLEvenement, membreEvenement } from "../../donnees";
import { createClient } from "@/lib/supabase/server";
import { ajouterAction, ajouterModele, basculerAction, retirerAction } from "./actions";

type Props = { evenementId: string; assoId: string; gere: boolean; echec: boolean };

export async function Checklist({ evenementId, assoId, gere, echec }: Props) {
  const assos = await assosDeLEvenement({ id: evenementId, asso_id: assoId });
  if (!(await membreEvenement({ id: evenementId, asso_id: assoId }))) return null; // organisation interne à l'asso
  const supabase = await createClient();
  const [actions, membres] = await Promise.all([
    supabase
      .from("evenement_actions")
      .select("id, libelle, responsable_id, echeance, fait")
      .eq("evenement_id", evenementId)
      .order("echeance", { nullsFirst: false })
      .order("created_at"),
    supabase.from("membres").select("user_id, profiles(nom)").in("asso_id", assos),
  ]);
  // Table absente tant que la migration n'est pas appliquée : la fiche reste utilisable.
  if (actions.error || membres.error) {
    console.error(actions.error?.message ?? membres.error?.message);
    return <Card>La checklist d&apos;organisation est momentanément indisponible.</Card>;
  }
  // Un membre de deux assos co-organisatrices n'apparaît qu'une fois.
  const equipe = [
    ...new Map(
      membres.data.map((m) => [m.user_id as string, { id: m.user_id as string, nom: [m.profiles].flat()[0]?.nom || "Sans nom" }]),
    ).values(),
  ];
  const nom = (id: string | null) => equipe.find((m) => m.id === id)?.nom;
  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const faits = actions.data.filter((a) => a.fait).length;

  return (
    <Card className="flex flex-col gap-3">
      <div id="organisation" className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl">Organisation</h2>
        {actions.data.length > 0 && <Badge ton={faits === actions.data.length ? "sauge" : "moutarde"}>{faits}/{actions.data.length}</Badge>}
      </div>
      {echec && <Alerte ton="erreur">La modification n’a pas été enregistrée.</Alerte>}
      {actions.data.length === 0 && <p>Aucune action pour le moment.</p>}
      <ul className="flex flex-col divide-y divide-trait/30">
        {actions.data.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 py-2">
            <div className="min-w-0 flex-1">
              <p className={`break-words font-semibold ${a.fait ? "line-through opacity-60" : ""}`}>{a.libelle}</p>
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span>{nom(a.responsable_id) ?? "Sans responsable"}</span>
                {a.echeance && (
                  <Badge ton={!a.fait && a.echeance < aujourdhui ? "terracotta" : "sable"}>
                    {!a.fait && a.echeance < aujourdhui ? "En retard · " : ""}
                    {new Date(a.echeance).toLocaleDateString("fr-FR", { timeZone: "UTC" })}
                  </Badge>
                )}
              </p>
            </div>
            {gere && (
              <>
                <form action={basculerAction.bind(null, evenementId, a.id, !a.fait)}>
                  <Button type="submit" variant="secondaire">{a.fait ? "Rouvrir" : "Fait"}</Button>
                </form>
                <form action={retirerAction.bind(null, evenementId, a.id)}>
                  <Button type="submit" variant="secondaire" aria-label={`Retirer ${a.libelle}`}>×</Button>
                </form>
              </>
            )}
          </li>
        ))}
      </ul>
      {gere && actions.data.length === 0 && (
        <form action={ajouterModele.bind(null, evenementId)}>
          <Button type="submit" variant="doux">Partir de la checklist type</Button>
        </form>
      )}
      {gere && (
        <form action={ajouterAction.bind(null, evenementId)} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="min-w-0 flex-1">
            <Input id="libelle" name="libelle" label="Nouvelle action" maxLength={200} required />
          </div>
          <Select id="responsable" name="responsable" label="Responsable">
            <option value="">Personne</option>
            {equipe.map((m) => (
              <option key={m.id} value={m.id}>{m.nom}</option>
            ))}
          </Select>
          <Input id="echeance" name="echeance" label="Échéance" type="date" />
          <Button type="submit">Ajouter</Button>
        </form>
      )}
    </Card>
  );
}
