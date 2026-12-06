import { Alerte, Badge, Card, EtatVide, Envoyer, Input, Onglets, Titre } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { ajouterMandat, fixerElection } from "./actions";
import { ONGLETS_PASSATION } from "../passation/onglets";
import { aujourdhui, contexte, dateFr, inactif } from "./commun";

type Mandat = { id: string; poste: string; personne: string; debut: string; fin: string | null };

export default async function PageMandats({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, ecrit } = await contexte();
  const entete = (
    <>
      <Titre icone="fleche" sousTitre="Qui a tenu quel poste, et quand le prochain bureau est élu.">
        Mandats
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/mandats" label="Passation" />
    </>
  );
  const supabase = await createClient();
  const [mandats, election] = await Promise.all([
    supabase.from("mandats").select("id, poste, personne, debut, fin").eq("asso_id", asso.id).order("debut", { ascending: false }),
    supabase.from("elections").select("prevue_le").eq("asso_id", asso.id).maybeSingle(),
  ]);
  if (inactif(mandats.error?.code))
    return (
      <>
        {entete}
        <EtatVide>Le module Mandats n&apos;est pas encore activé.</EtatVide>
      </>
    );
  if (mandats.error) throw new Error(`mandats: ${mandats.error.message}`);

  const jour = aujourdhui();
  const tous = mandats.data as Mandat[];
  const enCours = tous.filter((m) => m.debut <= jour && (!m.fin || m.fin >= jour));
  const passes = tous.filter((m) => m.fin && m.fin < jour);
  const liste = (l: Mandat[]) => (
    <ul className="flex flex-col gap-1">
      {l.map((m) => (
        <li key={m.id} className="flex flex-wrap items-center gap-2">
          <Badge>{m.poste}</Badge>
          <span className="font-semibold">{m.personne}</span>
          <span className="text-sm">
            depuis le {dateFr(m.debut)}
            {m.fin && ` jusqu’au ${dateFr(m.fin)}`}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {entete}
      <div className="flex max-w-3xl flex-col gap-4">
        {erreur && <Alerte ton="erreur">Enregistrement impossible : vérifie les dates et tes droits.</Alerte>}
        <Card className="flex flex-col gap-3">
          <p>
            <strong>Prochaine élection :</strong> {election.data ? dateFr(election.data.prevue_le) : "non fixée"}
          </p>
          {ecrit && (
            <form action={fixerElection} className="flex flex-wrap items-end gap-2">
              <Input id="prevue_le" label="Date de l’élection" name="prevue_le" type="date" required />
              <Envoyer>Enregistrer</Envoyer>
            </form>
          )}
        </Card>
        <Card className="flex flex-col gap-2">
          <h2 className="text-2xl">Bureau actuel</h2>
          {enCours.length ? liste(enCours) : <p className="text-brun/70">Aucun mandat en cours enregistré.</p>}
        </Card>
        <Card className="flex flex-col gap-2">
          <h2 className="text-2xl">Anciens bureaux</h2>
          {passes.length ? liste(passes) : <p className="text-brun/70">Aucun mandat passé.</p>}
        </Card>
        {ecrit && (
          <Card>
            <form action={ajouterMandat} className="grid gap-3 sm:grid-cols-2">
              <h2 className="text-2xl sm:col-span-2">Ajouter un mandat</h2>
              <Input id="poste" label="Poste" name="poste" required />
              <Input id="personne" label="Nom" name="personne" required />
              <Input id="debut" label="Début" name="debut" type="date" required />
              <Input id="fin" label="Fin (si terminé)" name="fin" type="date" />
              <div>
                <Envoyer>Ajouter</Envoyer>
              </div>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
