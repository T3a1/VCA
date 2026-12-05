import Link from "next/link";
import { Button, Card, Input } from "@/components/ui";
import { formaterPeriode } from "@/app/evenements/dates";
import { createClient } from "@/lib/supabase/server";
import { creerReunion } from "./actions";
import { contexte } from "./donnees";

export default async function PageReunions({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { assoId, assoNom, ecrit } = await contexte();
  const { erreur } = await searchParams;
  const supabase = await createClient();
  const { data, error } = assoId
    ? await supabase.from("reunions").select("id, titre, debut, lieu").eq("asso_id", assoId).order("debut", { ascending: false })
    : { data: [], error: null };

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl md:text-4xl">
        Réunions <span className="surligne">{assoNom}</span>
      </h1>
      {erreur && <p className="font-semibold text-terracotta">Enregistrement impossible : vérifiez la saisie et vos droits.</p>}
      {!assoId && <p>Choisissez une association pour voir ses réunions.</p>}
      {error && <p className="font-semibold text-terracotta">Les réunions sont momentanément indisponibles.</p>}
      {assoId && data?.length === 0 && <p>Aucune réunion pour le moment.</p>}
      {data?.map((r) => (
        <Link key={r.id} href={`/reunions/${r.id}`}>
          <Card className="flex flex-col gap-1">
            <strong className="break-words">{r.titre}</strong>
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
  );
}
