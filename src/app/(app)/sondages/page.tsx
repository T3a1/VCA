import { Alerte, Button, Card, EtatVide, Envoyer, Input, Onglets, Titre, ZoneTexte } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { creerSondage, voter } from "./actions";
import { ONGLETS_REUNIONS } from "../reunions/onglets";
import { contexte, inactif } from "./commun";

type Sondage = { id: string; question: string; options: string[]; votes: { user_id: string; choix: number }[] };

export default async function PageSondages({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, userId, ecrit } = await contexte();
  const entete = (
    <>
      <Titre icone="personnes" sousTitre="Poser une question au bureau ou fixer une date à plusieurs.">
        Sondages
      </Titre>
      <Onglets onglets={ONGLETS_REUNIONS} actif="/sondages" label="Réunions" />
    </>
  );
  const { data, error } = await (await createClient())
    .from("sondages")
    .select("id, question, options, votes(user_id, choix)")
    .eq("asso_id", asso.id)
    .order("created_at", { ascending: false });
  if (inactif(error?.code))
    return (
      <>
        {entete}
        <EtatVide>Le module Sondages n&apos;est pas encore activé.</EtatVide>
      </>
    );
  if (error) throw new Error(`sondages: ${error.message}`);

  return (
    <>
      {entete}
      <div className="flex max-w-3xl flex-col gap-4">
        {erreur && <Alerte ton="erreur">Impossible : il faut une question et 2 à 10 choix différents.</Alerte>}
        {data.length === 0 && <EtatVide>Aucun sondage.</EtatVide>}
        {(data as Sondage[]).map((s) => (
          <Card key={s.id} className="flex flex-col gap-2">
            <h2 className="text-xl">{s.question}</h2>
            {s.options.map((option, i) => {
              const voix = s.votes.filter((v) => v.choix === i).length;
              const mien = s.votes.some((v) => v.user_id === userId && v.choix === i);
              return (
                <form key={option} action={voter} className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="sondage" value={s.id} />
                  <input type="hidden" name="choix" value={i} />
                  <Button variant={mien ? "primaire" : "secondaire"} type="submit" aria-pressed={mien}>{option}</Button>
                  <span className="text-sm">{voix} voix{mien && " (dont la tienne)"}</span>
                </form>
              );
            })}
          </Card>
        ))}
        {ecrit && (
          <Card>
            <form action={creerSondage} className="flex flex-col gap-3">
              <h2 className="text-2xl">Nouveau sondage</h2>
              <Input id="question" label="Question" name="question" required />
              <ZoneTexte id="options" label="Choix (un par ligne, dates possibles)" name="options" rows={3} required />
              <div>
                <Envoyer>Créer</Envoyer>
              </div>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
