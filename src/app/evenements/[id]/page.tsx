import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { publierSurDiscord } from "../actions";
import { formaterPeriode } from "../dates";
import { assosGerables, lireEvenement } from "../donnees";
import { PostsSociaux } from "./PostsSociaux";

const retours: Record<string, string> = {
  ok: "Événement publié sur Discord.",
  echec: "La publication Discord a échoué (en partie ou en totalité), réessayez.",
  droits: "Vous n'avez pas le droit de publier cet événement.",
};

export default async function PageEvenement({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ discord?: string }>;
}) {
  const membre = await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement) notFound();
  const { discord } = await searchParams;
  const gere = (await assosGerables(membre)).some((a) => a.id === evenement.asso_id);
  const publie = evenement.discord_message_id && evenement.discord_event_id;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/evenements" className="font-semibold text-terracotta">
        ← Tous les événements
      </Link>
      <header className="flex flex-col items-start gap-2">
        {evenement.assos && <Badge ton="moutarde">{evenement.assos.nom}</Badge>}
        <h1 className="text-4xl">{evenement.titre}</h1>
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
      {discord && <p className="font-semibold text-terracotta">{retours[discord]}</p>}
      {publie && <Badge ton="sauge" className="self-start">Publié sur Discord</Badge>}
      {gere && !publie && (
        <form action={publierSurDiscord.bind(null, evenement.id)}>
          <Button type="submit">Publier sur Discord</Button>
        </form>
      )}
      {gere && <PostsSociaux evenementId={evenement.id} />}
    </div>
  );
}
