import { Badge, Card, Envoyer, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { preparer, suivre } from "./actions";
import { contexte, dateFr, inactif } from "./commun";
import { CHECKLIST, convocation, proces, quorum, type Assemblee } from "./textes";

const zone = "w-full rounded-bouton border border-brun bg-papier px-3 py-2 font-normal";

export default async function PageAG({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, ecrit } = await contexte();
  const { data, error } = await (await createClient())
    .from("assemblees")
    .select("*")
    .eq("asso_id", asso.id)
    .order("tenue_le", { ascending: false });
  if (inactif(error?.code)) return <Card>Module Assemblée générale pas encore activé.</Card>;
  if (error) throw new Error(`assemblees: ${error.message}`);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Assemblée générale</span> — {asso.nom}
      </h1>
      {erreur && <p role="alert" className="font-semibold text-terracotta">Enregistrement impossible : vérifiez les champs et vos droits.</p>}
      {data.length === 0 && <Card>Aucune assemblée préparée.</Card>}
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
                  <label key={c} className="flex items-center gap-2">
                    <input type="checkbox" name="faits" value={c} defaultChecked={a.faits.includes(c)} /> {c}
                  </label>
                ))}
              </fieldset>
              <Input id={`p-${a.id}`} label="Présents" name="presents" type="number" min={0} defaultValue={a.presents ?? ""} />
              <label className="font-semibold">
                Décisions
                <textarea name="decisions" rows={4} defaultValue={a.decisions ?? ""} className={zone} />
              </label>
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
            <label className="font-semibold sm:col-span-2">
              Ordre du jour
              <textarea name="ordre_du_jour" rows={4} required className={zone} defaultValue={"1. Rapport moral\n2. Rapport financier\n3. Élection du bureau\n4. Questions diverses"} />
            </label>
            <div>
              <Envoyer>Créer</Envoyer>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
