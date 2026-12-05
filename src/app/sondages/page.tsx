import { Button, Card, Envoyer, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { creerSondage, voter } from "./actions";
import { contexte, inactif } from "./commun";

type Sondage = { id: string; question: string; options: string[]; votes: { user_id: string; choix: number }[] };

export default async function PageSondages({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, userId, ecrit } = await contexte();
  const { data, error } = await (await createClient())
    .from("sondages")
    .select("id, question, options, votes(user_id, choix)")
    .eq("asso_id", asso.id)
    .order("created_at", { ascending: false });
  if (inactif(error?.code)) return <Card>Module Sondages pas encore activé.</Card>;
  if (error) throw new Error(`sondages: ${error.message}`);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Sondages</span> — {asso.nom}
      </h1>
      {erreur && <p role="alert" className="font-semibold text-terracotta">Impossible : il faut une question et 2 à 10 choix différents.</p>}
      {data.length === 0 && <Card>Aucun sondage.</Card>}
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
                <span className="text-sm">{voix} voix{mien && " (dont la vôtre)"}</span>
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
            <label className="font-semibold">
              Choix (un par ligne, dates possibles)
              <textarea name="options" rows={3} required className="w-full rounded-bouton border border-brun bg-papier px-3 py-2 font-normal" />
            </label>
            <div>
              <Envoyer>Créer</Envoyer>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
