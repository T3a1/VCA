import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Alerte, Badge, Button, Card, Case, EtatVide, Input, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "@/app/(app)/evenements/donnees";
import { ongletsEvenement } from "@/app/(app)/evenements/onglets";
import { euros, recettes } from "@/lib/billetterie";
import { ajouterTarif, pointer, regler, retirer, retirerTarif } from "./actions";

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
  const [reglage, liste, tarifsBruts] = await Promise.all([
    supabase.from("inscription_reglages").select("ouvertes, capacite").eq("evenement_id", evenement.id).maybeSingle(),
    supabase.from("inscriptions").select("id, nom, email, created_at, present_at").eq("evenement_id", evenement.id).order("created_at"),
    // Table absente (migration pas appliquée) : aucun tarif.
    supabase.from("billet_tarifs").select("id, nom, prix, places").eq("evenement_id", evenement.id).order("created_at"),
  ]);
  const tarifs = (tarifsBruts.error ? [] : tarifsBruts.data ?? []).map((t) => ({ id: t.id as string, nom: t.nom as string, prix: Number(t.prix), places: t.places as number | null }));
  // La colonne tarif_id n'existe qu'avec la migration : on ne la lit que si des tarifs existent.
  const { data: parTarif } = tarifs.length ? await supabase.from("inscriptions").select("tarif_id").eq("evenement_id", evenement.id) : { data: [] };
  const inscritsTarif = (parTarif ?? []).map((i) => ({ tarif_id: (i.tarif_id as string | null) ?? null }));
  const bilan = recettes(tarifs, inscritsTarif);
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
          {!tarifsBruts.error && (
            <Card className="flex flex-col gap-3">
              <h2 className="text-2xl">Tarifs</h2>
              {tarifs.length === 0 && <p className="text-sm">Aucun tarif : l&apos;inscription est libre. Ajoutes-en pour proposer plusieurs prix.</p>}
              <ul className="flex flex-col divide-y divide-trait/30">
                {bilan.lignes.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span><strong>{l.nom}</strong> · {l.prix === 0 ? "Gratuit" : euros(l.prix)} · {l.inscrits} inscrit(s){l.places ? ` / ${l.places}` : ""} · {euros(l.recette)}</span>
                    <form action={retirerTarif.bind(null, evenement.id, l.id)}><Button type="submit" variant="secondaire">Retirer</Button></form>
                  </li>
                ))}
              </ul>
              {tarifs.length > 0 && <p className="font-semibold">Recette estimée : {euros(bilan.total)}{bilan.sansTarif > 0 ? ` (${bilan.sansTarif} inscrit(s) sans tarif)` : ""}</p>}
              <form action={ajouterTarif.bind(null, evenement.id)} className="flex flex-wrap items-end gap-3">
                <Input id="tarif-nom" name="nom" label="Nom du tarif" maxLength={80} required />
                <Input id="tarif-prix" name="prix" label="Prix (€)" inputMode="decimal" required />
                <Input id="tarif-places" name="places" label="Places (facultatif)" type="number" min={1} />
                <Button type="submit">Ajouter</Button>
              </form>
            </Card>
          )}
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
