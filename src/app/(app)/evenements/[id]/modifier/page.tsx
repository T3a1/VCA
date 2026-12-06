import { notFound, redirect } from "next/navigation";
import { Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { isoVersParis } from "../../dates";
import { gereEvenement, lireEvenement } from "../../donnees";
import { Formulaire } from "../../nouveau/Formulaire";
import { ongletsEvenement } from "../../onglets";

export default async function PageModifier({ params }: { params: Promise<{ id: string }> }) {
  await requireMember();
  const e = await lireEvenement((await params).id);
  if (!e) notFound();
  if (!(await gereEvenement(e))) redirect(`/evenements/${e.id}`);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Titre icone="calendrier" sousTitre={e.titre}>Modifier l&apos;événement</Titre>
        <Onglets label="Événement" onglets={ongletsEvenement(e.id, true)} actif={`/evenements/${e.id}`} />
      </div>
      <Formulaire
        assos={[{ id: e.asso_id, nom: e.assos?.nom ?? "Association" }]}
        initial={{
          id: e.id,
          asso_id: e.asso_id,
          titre: e.titre,
          lieu: e.lieu ?? "",
          debut: isoVersParis(e.debut),
          fin: isoVersParis(e.fin),
          description: e.description ?? "",
        }}
      />
    </div>
  );
}
