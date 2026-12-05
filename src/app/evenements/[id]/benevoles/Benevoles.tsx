import { Badge, Button, Card, Input } from "@/components/ui";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formaterPeriode, isoVersParis } from "../../dates";
import { ajouterCreneau, desinscrire, retirerCreneau, sInscrire } from "./actions";

type Props = { evenement: { id: string; asso_id: string; debut: string; fin: string }; gere: boolean; etat?: string };
type Creneau = {
  id: string;
  libelle: string;
  debut: string;
  fin: string;
  places: number;
  benevoles: { user_id: string; profiles: { nom: string | null } | { nom: string | null }[] | null }[];
};

export async function Benevoles({ evenement, gere, etat }: Props) {
  const membre = await getCurrentMember(evenement.asso_id);
  if (!membre) return null; // organisation interne à l'asso
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("benevole_creneaux")
    .select("id, libelle, debut, fin, places, benevoles(user_id, profiles(nom))")
    .eq("evenement_id", evenement.id)
    .order("debut");
  // Table absente tant que la migration n'est pas appliquée : la fiche reste utilisable.
  if (error) {
    console.error(error.message);
    return <Card>Les créneaux bénévoles sont momentanément indisponibles.</Card>;
  }
  const creneaux = data as unknown as Creneau[];
  if (!gere && creneaux.length === 0) return null;
  const termine = Date.parse(evenement.fin) <= Date.now();

  return (
    <Card className="flex flex-col gap-3">
      <h2 id="benevoles" className="text-2xl">Bénévoles</h2>
      {etat && (
        <p role="alert" className="font-semibold text-terracotta">
          {etat === "complet" ? "Ce créneau est complet." : "La modification n’a pas été enregistrée."}
        </p>
      )}
      {creneaux.length === 0 && <p>Aucun créneau pour le moment.</p>}
      <ul className="flex flex-col divide-y divide-brun/30">
        {creneaux.map((c) => {
          const inscrit = c.benevoles.some((b) => b.user_id === membre.userId);
          const complet = c.benevoles.length >= c.places;
          return (
            <li key={c.id} className="flex flex-col gap-2 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="break-words font-semibold">{c.libelle}</p>
                <Badge ton={complet ? "sauge" : "moutarde"}>{c.benevoles.length}/{c.places}</Badge>
              </div>
              <p className="text-sm">{formaterPeriode(c.debut, c.fin)}</p>
              <ul className="flex flex-wrap gap-2 text-sm">
                {c.benevoles.map((b) => {
                  const nom = [b.profiles].flat()[0]?.nom || "Sans nom";
                  return (
                    <li key={b.user_id} className="flex items-center gap-1">
                      <span>{nom}</span>
                      {gere && b.user_id !== membre.userId && (
                        <form action={desinscrire.bind(null, evenement.id, c.id, b.user_id)}>
                          <Button type="submit" variant="doux" aria-label={`Retirer ${nom}`}>×</Button>
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap gap-2">
                {!termine && inscrit && (
                  <form action={desinscrire.bind(null, evenement.id, c.id, membre.userId)}>
                    <Button type="submit" variant="secondaire">Me désinscrire</Button>
                  </form>
                )}
                {!termine && !inscrit && !complet && (
                  <form action={sInscrire.bind(null, evenement.id, c.id)}>
                    <Button type="submit">Je participe</Button>
                  </form>
                )}
                {gere && (
                  <form action={retirerCreneau.bind(null, evenement.id, c.id)}>
                    <Button type="submit" variant="doux">Supprimer le créneau</Button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {gere && !termine && (
        <form action={ajouterCreneau.bind(null, evenement.id)} className="flex flex-col gap-3">
          <Input id="creneau" name="libelle" label="Nouveau créneau (poste)" required maxLength={200} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input id="creneau-debut" name="debut" label="Début" type="datetime-local" defaultValue={isoVersParis(evenement.debut)} required />
            <Input id="creneau-fin" name="fin" label="Fin" type="datetime-local" defaultValue={isoVersParis(evenement.fin)} required />
            <Input id="places" name="places" label="Places" type="number" min={1} max={500} defaultValue={2} required />
          </div>
          <Button type="submit" variant="secondaire" className="self-start">Ajouter le créneau</Button>
        </form>
      )}
    </Card>
  );
}
