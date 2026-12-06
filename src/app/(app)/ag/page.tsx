import Link from "next/link";
import { Alerte, Badge, Card, Case, EtatVide, Envoyer, Input, Onglets, Titre, ZoneTexte } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { preparer, suivre } from "./actions";
import { ONGLETS_REUNIONS } from "../reunions/onglets";
import { contexte, dateFr, inactif } from "./commun";
import { CHECKLIST, convocation, proces, quorum, type Assemblee } from "./textes";

export default async function PageAG({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, ecrit } = await contexte();
  const entete = (
    <>
      <Titre icone="personnes" sousTitre="Préparer la convocation, suivre le quorum et garder le procès-verbal.">
        Assemblée générale
      </Titre>
      <Onglets onglets={ONGLETS_REUNIONS} actif="/ag" label="Réunions" />
    </>
  );
  const { data, error } = await (await createClient())
    .from("assemblees")
    .select("*")
    .eq("asso_id", asso.id)
    .order("tenue_le", { ascending: false });
  if (inactif(error?.code))
    return (
      <>
        {entete}
        <EtatVide>Le module Assemblée générale n&apos;est pas encore activé.</EtatVide>
      </>
    );
  if (error) throw new Error(`assemblees: ${error.message}`);

  return (
    <>
      {entete}
      <div className="flex max-w-3xl flex-col gap-4">
        {ecrit && (
          <p>
            <Link href="/ag/rapport" className="font-semibold text-terracotta underline">
              Rédiger le rapport moral avec l&apos;IA
            </Link>
          </p>
        )}
        {erreur && <Alerte ton="erreur">Enregistrement impossible : vérifie les champs et tes droits.</Alerte>}
        {data.length === 0 && <EtatVide>Aucune assemblée préparée.</EtatVide>}
        {(data as Assemblee[]).map((a) => (
          <Card key={a.id} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl">AG du {dateFr(a.tenue_le)}</h2>
              <Badge>quorum {quorum(a)}/{a.inscrits}</Badge>
              {a.presents !== null && (
                <Badge ton={a.presents >= quorum(a) ? "sauge" : "terracotta"}>{a.presents >= quorum(a) ? "Quorum atteint" : "Quorum non atteint"}</Badge>
              )}
            </div>
            {ecrit && (
              <form action={suivre} className="flex flex-col gap-2">
                <input type="hidden" name="ag" value={a.id} />
                <fieldset>
                  <legend className="font-semibold">Préparation</legend>
                  {CHECKLIST.map((c) => (
                    <Case key={c} name="faits" value={c} defaultChecked={a.faits.includes(c)}>
                      {c}
                    </Case>
                  ))}
                </fieldset>
                <Input id={`p-${a.id}`} label="Présents" name="presents" type="number" min={0} defaultValue={a.presents ?? ""} />
                <ZoneTexte id={`d-${a.id}`} label="Décisions" name="decisions" rows={4} defaultValue={a.decisions ?? ""} />
                <div>
                  <Envoyer>Enregistrer</Envoyer>
                </div>
              </form>
            )}
            <details>
              <summary className="cursor-pointer font-semibold">Convocation à copier</summary>
              <pre className="whitespace-pre-wrap text-sm">{convocation(asso.nom, a)}</pre>
            </details>
            <details>
              <summary className="cursor-pointer font-semibold">PV pré-rempli</summary>
              <pre className="whitespace-pre-wrap text-sm">{proces(asso.nom, a)}</pre>
            </details>
          </Card>
        ))}
        {ecrit && (
          <Card>
            <form action={preparer} className="grid gap-3 sm:grid-cols-2">
              <h2 className="text-2xl sm:col-span-2">Préparer une AG</h2>
              <Input id="tenue_le" label="Date" name="tenue_le" type="date" required />
              <Input id="lieu" label="Lieu" name="lieu" required />
              <Input id="inscrits" label="Nombre de membres" name="inscrits" type="number" min={1} required />
              <Input id="quorum_pct" label="Quorum (%)" name="quorum_pct" type="number" min={0} max={100} defaultValue={25} required />
              <div className="sm:col-span-2">
                <ZoneTexte id="ordre_du_jour" label="Ordre du jour" name="ordre_du_jour" rows={4} required defaultValue={"1. Rapport moral\n2. Rapport financier\n3. Élection du bureau\n4. Questions diverses"} />
              </div>
              <div>
                <Envoyer>Créer</Envoyer>
              </div>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
