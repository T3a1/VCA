import { Badge, Button, Card, Input } from "@/components/ui";
import { formaterPeriode } from "../../../evenements/dates";
import { lireInscriptionPublique } from "../../public";
import { sInscrire } from "./actions";

const MESSAGES: Record<string, string> = {
  ok: "Votre inscription est enregistrée.",
  complet: "L’événement est complet.",
  fermees: "Les inscriptions sont fermées.",
  saisie: "Indiquez votre nom et une adresse email valide.",
  erreur: "L’inscription a échoué, réessayez dans un instant.",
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
        <Card>Les inscriptions ne sont pas ouvertes pour cet événement.</Card>
      ) : (
        <>
          <header className="flex flex-col items-start gap-2">
            {infos.evenement.assos && <Badge ton="moutarde">{infos.evenement.assos.nom}</Badge>}
            <h1 className="max-w-full break-words text-4xl">{infos.evenement.titre}</h1>
            <p>
              {formaterPeriode(infos.evenement.debut, infos.evenement.fin)}
              {infos.evenement.lieu && ` · ${infos.evenement.lieu}`}
            </p>
            {infos.restantes !== null && (
              <Badge ton={infos.restantes ? "sauge" : "terracotta"}>
                {infos.restantes ? `${infos.restantes} place(s) restante(s)` : "Complet"}
              </Badge>
            )}
          </header>
          {infos.evenement.description && <p className="whitespace-pre-line">{infos.evenement.description}</p>}
          {etat && MESSAGES[etat] && <p role="status" className="font-semibold text-terracotta">{MESSAGES[etat]}</p>}
          {etat !== "ok" && infos.restantes !== 0 && (
            <Card ombre>
              <form action={sInscrire.bind(null, id)} className="flex flex-col gap-4">
                <Input id="nom" name="nom" label="Nom et prénom" maxLength={100} required />
                <Input id="email" name="email" label="Email" type="email" maxLength={200} required />
                <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                <p className="text-sm">Votre nom et votre email sont transmis au bureau de l’association pour gérer cet événement.</p>
                <Button type="submit" className="self-start">S’inscrire</Button>
              </form>
            </Card>
          )}
        </>
      )}
    </main>
  );
}
