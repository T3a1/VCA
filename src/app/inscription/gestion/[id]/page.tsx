import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AppLayout, Button, Card, Input } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "../../../evenements/donnees";
import { LIENS } from "../../../wiki/liens";
import { regler, retirer } from "./actions";

export default async function PageGestion({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement || !(await gereEvenement(evenement))) notFound();
  const { erreur } = await searchParams;
  const supabase = await createClient();
  const [reglage, liste] = await Promise.all([
    supabase.from("inscription_reglages").select("ouvertes, capacite").eq("evenement_id", evenement.id).maybeSingle(),
    supabase.from("inscriptions").select("id, nom, email, created_at").eq("evenement_id", evenement.id).order("created_at"),
  ]);
  const indisponible = reglage.error ?? liste.error;
  if (indisponible) console.error(`inscriptions: ${indisponible.message}`);
  const h = await headers();
  const lienPublic = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/inscription/e/${evenement.id}`;

  return (
    <AppLayout liens={LIENS}>
      <div className="flex max-w-2xl flex-col gap-5">
        <Link href={`/evenements/${evenement.id}`} className="font-semibold text-terracotta">← {evenement.titre}</Link>
        <h1 className="text-4xl">Inscriptions</h1>
        {erreur && <p role="alert" className="font-semibold text-terracotta">La modification n’a pas été enregistrée.</p>}
        {indisponible ? (
          <Card>Les inscriptions sont momentanément indisponibles.</Card>
        ) : (
          <>
            <Card className="flex flex-col gap-4">
              <form action={regler.bind(null, evenement.id)} className="flex flex-col items-start gap-3">
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" name="ouvertes" defaultChecked={reglage.data?.ouvertes} />
                  Inscriptions ouvertes
                </label>
                <Input id="capacite" name="capacite" label="Capacité (vide = illimitée)" type="number" min={1} defaultValue={reglage.data?.capacite ?? ""} />
                <Button type="submit">Enregistrer</Button>
              </form>
              {reglage.data?.ouvertes && (
                <p className="break-all text-sm">
                  Lien public à partager : <a className="underline" href={lienPublic}>{lienPublic}</a>
                </p>
              )}
            </Card>
            <Card className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl">
                  Participants : {liste.data!.length}
                  {reglage.data?.capacite ? ` / ${reglage.data.capacite}` : ""}
                </h2>
                <a className="font-semibold text-terracotta underline" href={`/inscription/gestion/${evenement.id}/export`}>Exporter en CSV</a>
              </div>
              {liste.data!.length === 0 && <p>Personne pour le moment.</p>}
              <ul className="flex flex-col divide-y divide-brun/30">
                {liste.data!.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0 break-all"><strong>{i.nom}</strong> · {i.email}</span>
                    <form action={retirer.bind(null, evenement.id, i.id)}>
                      <Button type="submit" variant="secondaire">Retirer</Button>
                    </form>
                  </li>
                ))}
              </ul>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
