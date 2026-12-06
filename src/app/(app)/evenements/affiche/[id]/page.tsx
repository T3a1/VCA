import Link from "next/link";
import { notFound } from "next/navigation";
import { Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { gereEvenement, lireEvenement } from "../../donnees";
import { ongletsEvenement } from "../../onglets";
import { TONS, type Ton } from "../rendu";

export default async function PageAffiche({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ton?: string }>;
}) {
  await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement) notFound();
  const demande = (await searchParams).ton ?? "";
  const ton: Ton = Object.hasOwn(TONS, demande) ? (demande as Ton) : "terracotta";
  const image = `/evenements/affiche/${evenement.id}/image?ton=${ton}`;

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div>
        <Titre icone="calendrier" sousTitre={evenement.titre}>Affiche</Titre>
        <Onglets label="Événement" onglets={ongletsEvenement(evenement.id, await gereEvenement(evenement))} actif={`/evenements/${evenement.id}`} />
      </div>
      <nav aria-label="Couleur de l'affiche" className="flex gap-4">
        {Object.entries(TONS).map(([cle, libelle]) => (
          <Link
            key={cle}
            href={`/evenements/affiche/${evenement.id}?ton=${cle}`}
            aria-current={cle === ton ? "true" : undefined}
            className={`font-semibold ${cle === ton ? "surligne" : "text-terracotta underline"}`}
          >
            {libelle}
          </Link>
        ))}
      </nav>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt={`Affiche de ${evenement.titre}`} width={1080} height={1350} className="h-auto w-full rounded-carte border border-trait shadow-carte" />
      <a
        href={`${image}&telecharger=1`}
        download
        className="self-start rounded-bouton border border-trait bg-terracotta px-4 py-2 font-semibold text-papier"
      >
        Télécharger l&apos;affiche
      </a>
    </div>
  );
}
