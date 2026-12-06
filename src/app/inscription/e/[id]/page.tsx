import { Alerte, Badge, Button, Card, EtatVide, Input, Titre } from "@/components/ui";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { lireInscriptionPublique } from "../../public";
import { sInscrire } from "./actions";

const MESSAGES: Record<string, { ton: "succes" | "erreur" | "info"; texte: string }> = {
  ok: { ton: "succes", texte: "Ton inscription est enregistrée." },
  complet: { ton: "info", texte: "L’événement est complet." },
  fermees: { ton: "info", texte: "Les inscriptions sont fermées." },
  saisie: { ton: "erreur", texte: "Indique ton nom et une adresse email valide." },
  erreur: { ton: "erreur", texte: "L’inscription a échoué, réessaie dans un instant." },
};

export const metadata = { title: "Inscription" };

export default async function PageInscription({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ etat?: string }>;
}) {
  const { id } = await params;
  const { etat } = await searchParams;
  const infos = await lireInscriptionPublique(id);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-5 px-5 py-10">
      {!infos ? (
        <EtatVide>Les inscriptions ne sont pas ouvertes pour cet événement.</EtatVide>
      ) : (
        <>
          <div className="flex flex-col items-start gap-2">
            {infos.evenement.assos && <Badge ton="moutarde">{infos.evenement.assos.nom}</Badge>}
            <Titre
              sousTitre={
                <>
                  {formaterPeriode(infos.evenement.debut, infos.evenement.fin)}
                  {infos.evenement.lieu && ` · ${infos.evenement.lieu}`}
                </>
              }
            >
              {infos.evenement.titre}
            </Titre>
            {infos.restantes !== null && (
              <Badge ton={infos.restantes ? "sauge" : "terracotta"}>
                {infos.restantes ? `${infos.restantes} place(s) restante(s)` : "Complet"}
              </Badge>
            )}
          </div>
          {infos.evenement.description && <p className="whitespace-pre-line">{infos.evenement.description}</p>}
          {etat && MESSAGES[etat] && <Alerte ton={MESSAGES[etat].ton}>{MESSAGES[etat].texte}</Alerte>}
          {etat !== "ok" && infos.restantes !== 0 && (
            <Card ombre>
              <form action={sInscrire.bind(null, id)} className="flex flex-col gap-4">
                <Input id="nom" name="nom" label="Nom et prénom" maxLength={100} required />
                <Input id="email" name="email" label="Email" type="email" maxLength={200} required />
                <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                <p className="text-sm">Ton nom et ton email sont transmis au bureau de l’association pour gérer cet événement.</p>
                <Button type="submit" className="self-start">S’inscrire</Button>
              </form>
            </Card>
          )}
        </>
      )}
    </main>
  );
}
