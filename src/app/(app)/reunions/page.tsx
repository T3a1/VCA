import Link from "next/link";
import { Alerte, Badge, Button, Card, EtatVide, Input, Onglets, Titre } from "@/components/ui";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { createClient } from "@/lib/supabase/server";
import { creerReunion } from "./actions";
import { contexte } from "./donnees";
import { ONGLETS_REUNIONS } from "./onglets";

/** Réunion qui commence dans moins de 15 min ou a commencé il y a moins de 3 h. */
function enCours(debut: string, maintenant: number) {
  const ecart = new Date(debut).getTime() - maintenant;
  return ecart <= 15 * 60_000 && ecart > -3 * 3600_000;
}

export default async function PageReunions({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { assoId, ecrit } = await contexte();
  const { erreur } = await searchParams;
  const supabase = await createClient();
  const { data, error } = assoId
    ? await supabase.from("reunions").select("id, titre, debut, lieu").eq("asso_id", assoId).order("debut", { ascending: false })
    : { data: [], error: null };
  const maintenant = Date.now();

  return (
    <>
      <Titre icone="personnes" sousTitre="Ordres du jour et comptes rendus de ton bureau.">
        Réunions
      </Titre>
      <Onglets onglets={ONGLETS_REUNIONS} actif="/reunions" label="Réunions" />
      <div className="flex max-w-2xl flex-col gap-6">
        {erreur && <Alerte ton="erreur">Enregistrement impossible : vérifie la saisie et tes droits.</Alerte>}
        {!assoId && <EtatVide>Choisis une association pour voir ses réunions.</EtatVide>}
        {error && <Alerte ton="erreur">Les réunions sont momentanément indisponibles.</Alerte>}
        {assoId && !error && data?.length === 0 && <EtatVide>Aucune réunion pour le moment.</EtatVide>}
        {data?.map((r) => (
          <Link key={r.id} href={`/reunions/${r.id}`}>
            <Card className="flex flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2">
                <strong className="break-words">{r.titre}</strong>
                {enCours(r.debut, maintenant) && (
                  <>
                    <Badge ton="sauge">En cours / Bientôt</Badge>
                    <span className="text-sm font-semibold underline">Rejoindre</span>
                  </>
                )}
              </span>
              <span className="text-sm">
                {formaterPeriode(r.debut, r.debut)}
                {r.lieu && ` · ${r.lieu}`}
              </span>
            </Card>
          </Link>
        ))}
        {ecrit && assoId && (
          <Card ombre>
            <form action={creerReunion} className="flex flex-col gap-4">
              <h2 className="text-2xl">Nouvelle réunion</h2>
              <Input id="titre" name="titre" label="Titre" required maxLength={200} />
              <Input id="debut" name="debut" label="Date et heure" type="datetime-local" required />
              <Input id="lieu" name="lieu" label="Lieu" maxLength={200} />
              <Button type="submit" className="self-start">Créer la réunion</Button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
