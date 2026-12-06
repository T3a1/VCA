import { notFound, redirect } from "next/navigation";
import { Alerte, Badge, Button, Card, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "@/app/(app)/evenements/donnees";
import { CODE } from "../../../billet";
import { pointer } from "../actions";

/** Page ouverte en scannant un billet : le bureau confirme la présence de l'inscrit. */
export default async function PagePointage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ code?: string; erreur?: string }>;
}) {
  await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement || !(await gereEvenement(evenement))) notFound();
  const { code, erreur } = await searchParams;
  if (!code || !CODE.test(code)) redirect(`/inscription/gestion/${evenement.id}`);
  const supabase = await createClient();
  const { data: inscrit } = await supabase
    .from("inscriptions")
    .select("id, nom, email, present_at")
    .eq("evenement_id", evenement.id)
    .eq("code", code)
    .maybeSingle();

  return (
    <div className="flex max-w-md flex-col gap-5">
      <Titre sousTitre={evenement.titre}>Pointage</Titre>
      {erreur && <Alerte ton="erreur">Le pointage n’a pas été enregistré, réessaie.</Alerte>}
      {!inscrit ? (
        <Alerte ton="erreur">Billet inconnu pour cet événement.</Alerte>
      ) : (
        <Card ombre className="flex flex-col items-start gap-3">
          <strong className="break-words text-xl">{inscrit.nom}</strong>
          <span className="break-all text-sm">{inscrit.email}</span>
          {inscrit.present_at ? (
            <Badge ton="sauge">Déjà pointé à {new Date(inscrit.present_at).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" })}</Badge>
          ) : (
            <form action={pointer.bind(null, evenement.id, inscrit.id, true, `/pointage?code=${code}`)}>
              <Button type="submit">Marquer présent</Button>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
