import { Alerte, Button, Card, EtatVide, Input, Onglets, Titre } from "@/components/ui";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { assosGerables, membreActif, peutGerer } from "@/app/(app)/evenements/donnees";
import { createClient } from "@/lib/supabase/server";
import { ONGLETS_CALENDRIER } from "../onglets";
import { ajouterLieu, annuler } from "./actions";
import { Reserver } from "./Reserver";

export default async function PageLieux({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const membre = await membreActif();
  const { erreur } = await searchParams;
  const supabase = await createClient();
  const [lieux, reservations, assos] = await Promise.all([
    supabase.from("lieux").select("id, nom, capacite").eq("espace_id", membre.espaceId).order("nom"),
    supabase
      .from("reservations")
      .select("id, lieu_id, asso_id, motif, debut, fin, assos(nom), lieux!inner(espace_id)")
      .eq("lieux.espace_id", membre.espaceId)
      .gte("fin", new Date().toISOString())
      .order("debut"),
    assosGerables(membre),
  ]);
  const gerees = new Set(assos.map((a) => a.id));

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Titre icone="calendrier" sousTitre="Salles et réservations">Lieux</Titre>
        <Onglets label="Calendrier" onglets={ONGLETS_CALENDRIER} actif="/calendrier/lieux" />
      </div>
      {erreur && <Alerte ton="erreur">L&apos;action n&apos;a pas été enregistrée : vérifie la saisie et tes droits.</Alerte>}
      {(lieux.error || reservations.error) && <Alerte ton="erreur">Les réservations sont momentanément indisponibles.</Alerte>}
      {lieux.data?.length === 0 && <EtatVide>Aucun lieu enregistré pour le moment.</EtatVide>}
      {lieux.data?.map((l) => {
        const siennes = reservations.data?.filter((r) => r.lieu_id === l.id) ?? [];
        return (
          <Card key={l.id} className="flex flex-col gap-2">
            <h2 className="break-words text-2xl">{l.nom}</h2>
            {l.capacite && <p className="text-sm">{l.capacite} places</p>}
            {siennes.length === 0 && <p>Libre, aucune réservation à venir.</p>}
            <ul className="flex flex-col divide-y divide-trait/30">
              {siennes.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{r.motif}</p>
                    <p className="text-sm">
                      {formaterPeriode(r.debut, r.fin)} · {([r.assos].flat()[0] as { nom?: string } | null)?.nom}
                    </p>
                  </div>
                  {gerees.has(r.asso_id) && (
                    <form action={annuler.bind(null, r.id)}>
                      <Button type="submit" variant="doux">Annuler</Button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      {assos.length > 0 && !!lieux.data?.length && (
        <Card ombre>
          <Reserver lieux={lieux.data} assos={assos} assoActive={membre.assoId ?? assos[0].id} />
        </Card>
      )}
      {peutGerer(membre) && (
        <Card>
          <form action={ajouterLieu} className="flex flex-col gap-4">
            <h2 className="text-2xl">Ajouter un lieu</h2>
            <Input id="nom" name="nom" label="Nom" required maxLength={100} />
            <Input id="capacite" name="capacite" label="Capacité" type="number" min={1} />
            <Button type="submit" variant="secondaire" className="self-start">Ajouter</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
