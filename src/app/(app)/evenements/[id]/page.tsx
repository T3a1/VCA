import Link from "next/link";
import { notFound } from "next/navigation";
import { Alerte, Badge, Button, Card, Case, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { publicationManquantes, webhookAsso } from "@/lib/discord";
import { extensionsDeLAsso } from "@/lib/extensions/serveur";
import { publierSurDiscord, publierSurTeams, supprimerEvenement } from "../actions";
import { formaterPeriode } from "../dates";
import { gereEvenement, lireEvenement } from "../donnees";
import { ongletsEvenement } from "../onglets";
import { Campagne } from "./Campagne";
import { PostsSociaux } from "./PostsSociaux";
import { LiensAgenda } from "../../calendrier/ical/LiensAgenda";
import { Checklist } from "./checklist/Checklist";
import { Benevoles } from "./benevoles/Benevoles";
import { Coorganisation } from "./coorga/Coorganisation";
import { Lecons } from "./Lecons";

const retours: Record<string, { ton: "succes" | "erreur" | "info"; texte: string }> = {
  ok: { ton: "succes", texte: "Événement publié sur Discord." },
  echec: { ton: "erreur", texte: "La publication Discord a échoué (en partie ou en totalité), réessaie." },
  droits: { ton: "erreur", texte: "Tu n'as pas le droit de publier cet événement." },
  passe: { ton: "info", texte: "Message publié. L'événement ayant déjà commencé, il n'est pas programmé sur Discord." },
  config: { ton: "info", texte: "Discord n'est pas entièrement configuré : la publication est incomplète." },
};

const retoursTeams: typeof retours = {
  ok: { ton: "succes", texte: "Annonce publiée dans Teams." },
  echec: { ton: "erreur", texte: "La publication Teams a échoué, vérifie le webhook dans Modules > Extensions." },
  droits: { ton: "erreur", texte: "Tu n'as pas le droit de publier cet événement." },
  config: { ton: "info", texte: "Teams n'est pas branché : ajoute-le dans Modules > Extensions." },
};

export default async function PageEvenement({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ teams?: string; discord?: string; erreur?: string; checklist?: string; benevoles?: string; coorga?: string }>;
}) {
  await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement) notFound();
  const { teams, discord, erreur, checklist, benevoles, coorga } = await searchParams;
  const gere = await gereEvenement(evenement);
  const actifs = gere ? (await extensionsDeLAsso(evenement.asso_id).catch(() => [])).filter((e) => e.actif).map((e) => e.id) : [];
  const publie = evenement.discord_message_id && evenement.discord_event_id;
  const manquantes = gere && !publie ? publicationManquantes(await webhookAsso(evenement.asso_id)) : [];

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Titre icone="calendrier" sousTitre={evenement.assos && <Badge ton="moutarde">{evenement.assos.nom}</Badge>}>
          {evenement.titre}
        </Titre>
        <Onglets label="Événement" onglets={ongletsEvenement(evenement.id, gere)} actif={`/evenements/${evenement.id}`} />
      </div>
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
      <Coorganisation evenement={evenement} echec={coorga === "echec"} />
      <Checklist evenementId={evenement.id} assoId={evenement.asso_id} gere={gere} echec={checklist === "echec"} />
      <Benevoles evenement={evenement} gere={gere} etat={benevoles} />
      {discord && retours[discord] && <Alerte ton={retours[discord].ton}>{retours[discord].texte}</Alerte>}
      {publie && <Badge ton="sauge" className="self-start">Publié sur Discord</Badge>}
      {manquantes.length > 0 && (
        <p className="text-sm">Configuration manquante : {manquantes.join(", ")}</p>
      )}
      {gere && !publie && (
        <form action={publierSurDiscord.bind(null, evenement.id)}>
          <Button type="submit">Publier sur Discord</Button>
        </form>
      )}
      {teams && retoursTeams[teams] && <Alerte ton={retoursTeams[teams].ton}>{retoursTeams[teams].texte}</Alerte>}
      {gere && actifs.includes("teams") && (
        <form action={publierSurTeams.bind(null, evenement.id)}>
          <Button type="submit" variant="secondaire">Publier dans Teams</Button>
        </form>
      )}
      {gere && <PostsSociaux evenementId={evenement.id} services={actifs} />}
      {gere && <Campagne evenementId={evenement.id} />}
      {gere && <Lecons evenement={evenement} />}
      {erreur === "copie" && (
        <Alerte ton="erreur">Événement créé, mais la checklist ou le budget n&apos;ont pas pu être entièrement repris.</Alerte>
      )}
      {erreur === "suppression" && (
        <Alerte ton="erreur">Suppression impossible : coche la confirmation et vérifie tes droits.</Alerte>
      )}
      {gere && (
        <Card className="flex flex-col items-start gap-3">
          <Link href={`/evenements/${evenement.id}/modifier`} className="font-semibold text-terracotta underline">
            Modifier l&apos;événement
          </Link>
          <Link href={`/assistant/agents?evenement=${evenement.id}`} className="font-semibold text-terracotta underline">
            Préparer avec les agents (rétroplanning, billetterie, post)
          </Link>
          <Link href={`/evenements/${evenement.id}/dupliquer`} className="font-semibold text-terracotta underline">
            Dupliquer l&apos;événement
          </Link>
          <form action={supprimerEvenement.bind(null, evenement.id)} className="flex flex-wrap items-center gap-3">
            <Case name="confirme" required>
              Confirmer la suppression définitive
            </Case>
            <Button type="submit" variant="secondaire">Supprimer</Button>
          </form>
          {publie && <p className="text-sm">L&apos;annonce déjà publiée sur Discord n&apos;est ni modifiée ni retirée.</p>}
        </Card>
      )}
    </div>
  );
}
