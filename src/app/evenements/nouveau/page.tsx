import { redirect } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { creerEvenement } from "../actions";
import { assosGerables } from "../donnees";

const erreurs: Record<string, string> = {
  droits: "Vous n'avez pas le droit de créer un événement pour cette asso.",
  champs: "Le titre, le début et la fin sont obligatoires.",
  dates: "La fin doit être après le début.",
  enregistrement: "L'enregistrement a échoué, réessayez.",
};

const champ = "w-full rounded-bouton border border-brun bg-papier px-3 py-2";

export default async function PageNouvelEvenement({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const assos = await assosGerables(await requireMember());
  if (assos.length === 0) redirect("/evenements");
  const { erreur } = await searchParams;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-4xl">
        Nouvel <span className="surligne">événement</span>
      </h1>
      {erreur && <p className="font-semibold text-terracotta">{erreurs[erreur]}</p>}
      <Card ombre>
        <form action={creerEvenement} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Association
            <select name="asso_id" className={champ}>
              {assos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nom}
                </option>
              ))}
            </select>
          </label>
          <Input id="titre" name="titre" label="Titre" required />
          <Input id="lieu" name="lieu" label="Lieu" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input id="debut" name="debut" label="Début" type="datetime-local" required />
            <Input id="fin" name="fin" label="Fin" type="datetime-local" required />
          </div>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Description
            <textarea name="description" rows={5} className={champ} />
          </label>
          <Button type="submit" className="self-start">
            Créer l&apos;événement
          </Button>
        </form>
      </Card>
    </div>
  );
}
