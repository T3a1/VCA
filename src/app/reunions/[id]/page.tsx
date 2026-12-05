import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { formaterPeriode } from "@/app/evenements/dates";
import { createClient } from "@/lib/supabase/server";
import { ajouterPoint, retirerPoint, supprimerReunion } from "../actions";
import { contexte, peutEcrire } from "../donnees";
import { lireCompteRendu } from "../redaction";
import { VueCompteRendu } from "./CompteRendu";
import { Notes } from "./Notes";

export default async function PageReunion({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  await contexte();
  const { id } = await params;
  const { erreur } = await searchParams;
  const supabase = await createClient();
  const { data: reunion } = await supabase.from("reunions").select("id, asso_id, titre, debut, lieu, notes, compte_rendu").eq("id", id).maybeSingle();
  if (!reunion) notFound();
  const { data: points, error } = await supabase
    .from("reunion_points")
    .select("id, titre, minutes")
    .eq("reunion_id", id)
    .order("created_at");
  const ecrit = await peutEcrire(reunion.asso_id);
  const compte = lireCompteRendu(reunion.compte_rendu);
  const duree = points?.reduce((total, p) => total + (p.minutes ?? 0), 0) ?? 0;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/reunions" className="font-semibold text-terracotta">
        ← Toutes les réunions
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="break-words text-3xl md:text-4xl">{reunion.titre}</h1>
        <p>
          {formaterPeriode(reunion.debut, reunion.debut)}
          {reunion.lieu && ` · ${reunion.lieu}`}
        </p>
      </header>
      {erreur && <p className="font-semibold text-terracotta">Action impossible : vérifiez la saisie et vos droits.</p>}
      <Card ombre className="flex flex-col gap-3">
        <h2 className="text-2xl">Ordre du jour</h2>
        {error && <p className="font-semibold text-terracotta">Ordre du jour momentanément indisponible.</p>}
        {points?.length === 0 && <p>Aucun point pour le moment.</p>}
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          {points?.map((p) => (
            <li key={p.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-words">
                  {p.titre}
                  {p.minutes && ` (${p.minutes} min)`}
                </span>
                {ecrit && (
                  <form action={retirerPoint.bind(null, id, p.id)}>
                    <Button type="submit" variant="doux">Retirer</Button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ol>
        {duree > 0 && <p className="text-sm font-semibold">Durée prévue : {duree} min</p>}
        {ecrit && (
          <form action={ajouterPoint.bind(null, id)} className="flex flex-col gap-3">
            <Input id="point" name="titre" label="Nouveau point" required maxLength={200} />
            <Input id="minutes" name="minutes" label="Durée (minutes)" type="number" min={1} max={480} />
            <Button type="submit" className="self-start">Ajouter le point</Button>
          </form>
        )}
      </Card>
      {(ecrit || compte) && (
        <Card ombre className="flex flex-col gap-4">
          <h2 className="text-2xl">Compte rendu</h2>
          {compte && <VueCompteRendu compte={compte} />}
          {ecrit && <Notes reunionId={id} initiales={reunion.notes ?? ""} existe={!!compte} />}
        </Card>
      )}
      {ecrit && (
        <form action={supprimerReunion.bind(null, id)} className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="confirme" required />
            Confirmer la suppression définitive
          </label>
          <Button type="submit" variant="secondaire">Supprimer la réunion</Button>
        </form>
      )}
    </div>
  );
}
