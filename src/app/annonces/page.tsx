import { redirect } from "next/navigation";
import { Button, Card, EtatVide, Envoyer, Input } from "@/components/ui";
import { dateFr, inactif } from "@/app/materiel/commun";
import { getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { publier, retirer } from "./actions";

export default async function PageAnnonces({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { active, membres } = await getContexte();
  if (!active) redirect("/espaces");
  const admin = membres.some((m) => m.role === "admin_espace" && m.espace_id === active.espace_id);

  const { data, error } = await (await createClient())
    .from("annonces")
    .select("id, titre, message, created_at")
    .eq("espace_id", active.espace_id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (inactif(error?.code)) return <Card>Module Annonces pas encore activé.</Card>;
  if (error) throw new Error(`annonces: ${error.message}`);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Annonces</span> de l’espace
      </h1>
      {erreur && <p role="alert" className="font-semibold text-terracotta">Impossible : vérifiez les champs et vos droits.</p>}
      {data.length === 0 && <EtatVide>Aucune annonce.</EtatVide>}
      {data.map((a) => (
        <Card key={a.id} className="flex flex-col gap-2">
          <h2 className="text-xl">{a.titre}</h2>
          <p className="text-sm">{dateFr(a.created_at)}</p>
          <p className="whitespace-pre-line">{a.message}</p>
          {admin && (
            <form action={retirer}>
              <input type="hidden" name="id" value={a.id} />
              <Button variant="secondaire" type="submit">Retirer</Button>
            </form>
          )}
        </Card>
      ))}
      {admin && (
        <Card>
          <form action={publier} className="flex flex-col gap-3">
            <Input id="titre" name="titre" label="Titre" required maxLength={200} />
            <label className="flex flex-col gap-1 font-semibold">
              Message
              <textarea name="message" required maxLength={2000} rows={4} className="rounded-bouton border border-brun bg-papier px-3 py-2 font-normal" />
            </label>
            <Envoyer>Publier à toutes les assos</Envoyer>
          </form>
        </Card>
      )}
    </div>
  );
}
