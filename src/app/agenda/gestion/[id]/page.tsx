import Link from "next/link";
import { redirect } from "next/navigation";
import { Alerte, Button, Card, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "@/app/(app)/evenements/donnees";
import { ongletsEvenement } from "@/app/(app)/evenements/onglets";
import { publier } from "./actions";

export default async function PageGestionPublique({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement || !(await gereEvenement(evenement))) redirect("/evenements");
  const { erreur } = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase.from("evenement_publics").select("evenement_id").eq("evenement_id", evenement.id).maybeSingle();
  const lien = `/agenda/e/${evenement.id}`;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Titre icone="calendrier" sousTitre={evenement.titre}>Page publique</Titre>
        <Onglets label="Événement" onglets={ongletsEvenement(evenement.id, true)} actif={`/agenda/gestion/${evenement.id}`} />
      </div>
      {(erreur || error) && <Alerte ton="erreur">La page publique est momentanément indisponible.</Alerte>}
      <Card ombre className="flex flex-col items-start gap-3">
        <p>
          {data
            ? "Cet événement est public : toute personne ayant le lien voit son titre, ses dates, son lieu et sa description."
            : "Cet événement n'est visible que des membres."}
        </p>
        {data && (
          <Link href={lien} className="font-semibold text-terracotta underline">
            Ouvrir la page à partager
          </Link>
        )}
        <form action={publier.bind(null, evenement.id, !data)}>
          <Button type="submit" variant={data ? "secondaire" : "primaire"}>{data ? "Retirer la page publique" : "Rendre public"}</Button>
        </form>
      </Card>
    </div>
  );
}
