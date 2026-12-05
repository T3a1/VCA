import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { publicationManquantes } from "@/lib/discord";
import { publierSurDiscord, supprimerEvenement } from "../actions";
import { formaterPeriode } from "../dates";
import { gereEvenement, lireEvenement } from "../donnees";
import { PostsSociaux } from "./PostsSociaux";
import { LiensAgenda } from "../../calendrier/ical/LiensAgenda";
import { Checklist } from "./checklist/Checklist";
import { Benevoles } from "./benevoles/Benevoles";

const retours: Record<string, string> = {
  ok: "Événement publié sur Discord.",
  echec: "La publication Discord a échoué (en partie ou en totalité), réessayez.",
  droits: "Vous n'avez pas le droit de publier cet événement.",
  passe: "Message publié. L'événement ayant déjà commencé, il n'est pas programmé sur Discord.",
  config: "Discord n'est pas entièrement configuré : la publication est incomplète.",
};

export default async function PageEvenement({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ discord?: string; erreur?: string; checklist?: string; benevoles?: string }>;
}) {
  await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement) notFound();
  const { discord, erreur, checklist, benevoles } = await searchParams;
  const gere = await gereEvenement(evenement);
  const publie = evenement.discord_message_id && evenement.discord_event_id;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/evenements" className="font-semibold text-terracotta">
        ← Tous les événements
      </Link>
      <header className="flex flex-col items-start gap-2">
        {evenement.assos && <Badge ton="moutarde">{evenement.assos.nom}</Badge>}
        <h1 className="max-w-full break-words text-3xl md:text-4xl">{evenement.titre}</h1>
      </header>
      <Card ombre className="flex flex-col gap-3">
        <p>
          <strong>Quand :</strong> {formaterPeriode(evenement.debut, evenement.fin)}
        </p>
        {evenement.lieu && (
          <p>
            <strong>Où :</strong> {evenement.lieu}
          </p>
        )}
        {evenement.description && <p className="whitespace-pre-line">{evenement.description}</p>}
      </Card>
      <LiensAgenda evenement={evenement} />
      <Link href={`/evenements/affiche/${evenement.id}`} className="font-semibold text-terracotta underline">
        Affiche de l&apos;événement
      </Link>
      {Date.parse(evenement.debut) <= Date.now() && (
        <Link href={`/evenements/${evenement.id}/bilan`} className="font-semibold text-terracotta underline">
          Bilan de l’événement
        </Link>
      )}
      <Checklist evenementId={evenement.id} assoId={evenement.asso_id} gere={gere} echec={checklist === "echec"} />
      <Benevoles evenement={evenement} gere={gere} etat={benevoles} />
      {discord && <p className="font-semibold text-terracotta">{retours[discord]}</p>}
      {publie && <Badge ton="sauge" className="self-start">Publié sur Discord</Badge>}
      {gere && !publie && publicationManquantes().length > 0 && (
        <p className="text-sm">Configuration manquante : {publicationManquantes().join(", ")}</p>
      )}
      {gere && !publie && (
        <form action={publierSurDiscord.bind(null, evenement.id)}>
          <Button type="submit">Publier sur Discord</Button>
        </form>
      )}
      {gere && <PostsSociaux evenementId={evenement.id} />}
      {erreur === "copie" && (
        <p className="font-semibold text-terracotta">Événement créé, mais la checklist ou le budget n&apos;ont pas pu être entièrement repris.</p>
      )}
      {erreur === "suppression" && (
        <p className="font-semibold text-terracotta">Suppression impossible : cochez la confirmation et vérifiez vos droits.</p>
      )}
      {gere && (
        <Card className="flex flex-col items-start gap-3">
          <Link href={`/agenda/gestion/${evenement.id}`} className="font-semibold text-terracotta underline">
            Page publique à partager
          </Link>
          <Link href={`/inscription/gestion/${evenement.id}`} className="font-semibold text-terracotta underline">
            Inscriptions et participants
          </Link>
          <Link href={`/evenements/${evenement.id}/modifier`} className="font-semibold text-terracotta underline">
            Modifier l&apos;événement
          </Link>
          <Link href={`/evenements/${evenement.id}/dupliquer`} className="font-semibold text-terracotta underline">
            Dupliquer l&apos;événement
          </Link>
          <form action={supprimerEvenement.bind(null, evenement.id)} className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="confirme" required />
              Confirmer la suppression définitive
            </label>
            <Button type="submit" variant="secondaire">Supprimer</Button>
          </form>
          {publie && <p className="text-sm">L&apos;annonce déjà publiée sur Discord n&apos;est ni modifiée ni retirée.</p>}
        </Card>
      )}
    </div>
  );
}
