import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Alerte, Badge, Button, Card, Case, EtatVide, Input, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "@/app/(app)/evenements/donnees";
import { ongletsEvenement } from "@/app/(app)/evenements/onglets";
import { pointer, regler, retirer } from "./actions";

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
    supabase.from("inscriptions").select("id, nom, email, created_at, present_at").eq("evenement_id", evenement.id).order("created_at"),
  ]);
  const indisponible = reglage.error ?? liste.error;
  if (indisponible) console.error(`inscriptions: ${indisponible.message}`);
  const presents = liste.data?.filter((i) => i.present_at).length ?? 0;
  const h = await headers();
  const lienPublic = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/inscription/e/${evenement.id}`;

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <div>
        <Titre icone="calendrier" sousTitre={evenement.titre}>Inscriptions</Titre>
        <Onglets label="Événement" onglets={ongletsEvenement(evenement.id, true)} actif={`/inscription/gestion/${evenement.id}`} />
      </div>
      {erreur && <Alerte ton="erreur">La modification n’a pas été enregistrée.</Alerte>}
      {indisponible ? (
        <Alerte ton="erreur">Les inscriptions sont momentanément indisponibles.</Alerte>
      ) : (
        <>
          <Card className="flex flex-col gap-4">
            <form action={regler.bind(null, evenement.id)} className="flex flex-col items-start gap-3">
              <Case name="ouvertes" defaultChecked={reglage.data?.ouvertes} className="font-semibold">
                Inscriptions ouvertes
              </Case>
              <Input id="capacite" name="capacite" label="Capacité (vide = illimitée)" type="number" min={1} defaultValue={reglage.data?.capacite ?? ""} />
              <Button type="submit">Enregistrer</Button>
            </form>
            {reglage.data?.ouvertes && (
              <p className="break-all text-sm">
                Lien public à partager : <a className="underline" href={lienPublic}>{lienPublic}</a>
              </p>
            )}
          </Card>
          {liste.data!.length > 0 && (
            <Card className="flex flex-wrap items-center gap-3">
              <Badge ton={presents === liste.data!.length ? "sauge" : "moutarde"}>
                {presents} présent(s) sur {liste.data!.length}
              </Badge>
              <span className="text-sm">
                Taux de présence : {Math.round((presents / liste.data!.length) * 100)} %. Scanne le QR code d’un billet avec ton téléphone pour pointer.
              </span>
            </Card>
          )}
          {liste.data!.length === 0 ? (
            <EtatVide>Personne ne s’est inscrit pour le moment.</EtatVide>
          ) : (
            <Card className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl">
                  Participants : {liste.data!.length}
                  {reglage.data?.capacite ? ` / ${reglage.data.capacite}` : ""}
                </h2>
                <a className="font-semibold text-terracotta underline" href={`/inscription/gestion/${evenement.id}/export`}>Exporter en CSV</a>
              </div>
              <ul className="flex flex-col divide-y divide-trait/30">
                {liste.data!.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0 break-all"><strong>{i.nom}</strong> · {i.email}</span>
                    <div className="flex flex-wrap gap-2">
                      <form action={pointer.bind(null, evenement.id, i.id, !i.present_at, "")}>
                        <Button type="submit" variant={i.present_at ? "primaire" : "secondaire"}>
                          {i.present_at ? "Présent ✓" : "Pointer"}
                        </Button>
                      </form>
                      <form action={retirer.bind(null, evenement.id, i.id)}>
                        <Button type="submit" variant="secondaire">Retirer</Button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
