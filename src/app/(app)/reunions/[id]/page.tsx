import { notFound } from "next/navigation";
import { Alerte, Badge, Button, Card, Case, Input, Onglets, Titre } from "@/components/ui";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { secretPartage } from "@/lib/partage";
import { createClient } from "@/lib/supabase/server";
import { nomSalle, urlSalle } from "@/lib/visio";
import { creerTachesDuCompteRendu } from "./actions";
import { ajouterPoint, retirerPoint, supprimerReunion } from "../actions";
import { contexte, peutEcrire } from "../donnees";
import { ONGLETS_REUNIONS } from "../onglets";
import { lireCompteRendu } from "../redaction";
import { VueCompteRendu } from "./CompteRendu";
import { Notes } from "./Notes";
import { lireLignes } from "./notes-live";
import { Visio } from "./Visio";

export default async function PageReunion({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string; taches?: string }>;
}) {
  const { membre } = await contexte();
  const { id } = await params;
  const { erreur, taches } = await searchParams;
  const supabase = await createClient();
  const { data: reunion } = await supabase.from("reunions").select("id, asso_id, titre, debut, lieu, notes, compte_rendu").eq("id", id).maybeSingle();
  if (!reunion) notFound();
  const [{ data: points, error }, ecrit, { data: profil }, { data: presences }] = await Promise.all([
    supabase.from("reunion_points").select("id, titre, minutes").eq("reunion_id", id).order("created_at"),
    peutEcrire(reunion.asso_id),
    supabase.from("profiles").select("nom").eq("id", membre.userId).maybeSingle(),
    // Table absente (migration pas appliquée) : liste vide.
    supabase.from("reunion_presences").select("user_id, rejoint_le, profiles(nom)").eq("reunion_id", id).order("rejoint_le"),
  ]);
  const presents = (presences ?? []).map((p) => {
    const lie = p.profiles as { nom: string } | { nom: string }[] | null;
    return { user_id: p.user_id as string, nom: (Array.isArray(lie) ? lie[0]?.nom : lie?.nom)?.trim() || "Membre" };
  });
  const salle = nomSalle(reunion.id, secretPartage());
  const nom = profil?.nom?.trim() || "Membre";
  const urls = { avecCamera: urlSalle(salle, { nom, camera: true }), sansCamera: urlSalle(salle, { nom }) };
  const compte = lireCompteRendu(reunion.compte_rendu);
  // Sans notes saisies à la main, le compte rendu part de ce que les membres ont écrit en direct.
  const { lignes: direct } = await lireLignes(id);
  const TITRES = { note: "Notes", decision: "Décisions", action: "Actions" } as const;
  const notesDirect = (["note", "decision", "action"] as const)
    .map((g) => ({ g, l: direct.filter((x) => x.genre === g) }))
    .filter(({ l }) => l.length > 0)
    .map(({ g, l }) => `${TITRES[g]} :\n${l.map((x) => `- ${x.contenu} (${x.auteur})`).join("\n")}`)
    .join("\n\n");
  const duree = points?.reduce((total, p) => total + (p.minutes ?? 0), 0) ?? 0;

  return (
    <>
      <Titre
        icone="personnes"
        sousTitre={`${formaterPeriode(reunion.debut, reunion.debut)}${reunion.lieu ? ` · ${reunion.lieu}` : ""}`}
      >
        {reunion.titre}
      </Titre>
      <Onglets onglets={ONGLETS_REUNIONS} actif="/reunions" label="Réunions" />
      <div className="flex flex-col gap-6">
        {taches !== undefined && <Alerte ton="info">{Number(taches) > 0 ? `${Number(taches)} tâche(s) créée(s) depuis le compte rendu.` : "Aucune nouvelle tâche : elles existent déjà ou le compte rendu n'a pas d'action."}</Alerte>}
        {erreur && <Alerte ton="erreur">Action impossible : vérifie la saisie et tes droits.</Alerte>}
        <Card ombre className="flex max-w-[110rem] flex-col gap-3">
          <h2 className="text-2xl">Visioconférence</h2>
          <Visio reunionId={reunion.id} urls={urls} bureau={ecrit} />
          {presents.length > 0 && (
            <div className="mt-3">
              <h3 className="mb-1 text-lg">Ont rejoint la visio ({presents.length})</h3>
              <ul className="flex flex-wrap gap-2">
                {presents.map((p) => (
                  <li key={p.user_id}>
                    <Badge ton="sauge">{p.nom}</Badge>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-sm">Partage d&apos;écran : bouton dans la barre de la salle (en bas).</p>
            </div>
          )}
        </Card>
        <Card ombre className="flex max-w-2xl flex-col gap-3">
          <h2 className="text-2xl">Ordre du jour</h2>
          {error && <Alerte ton="erreur">Ordre du jour momentanément indisponible.</Alerte>}
          {points?.length === 0 && <p className="text-brun/70">Aucun point pour le moment.</p>}
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            {points?.map((p) => (
              <li key={p.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="break-words">
                    {p.titre}
                    {p.minutes && ` (${p.minutes} min)`}
                  </span>
                  {ecrit && (
                    <form action={retirerPoint.bind(null, id, p.id)}>
                      <Button type="submit" variant="doux">Retirer</Button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ol>
          {duree > 0 && <p className="text-sm font-semibold">Durée prévue : {duree} min</p>}
          {ecrit && (
            <form action={ajouterPoint.bind(null, id)} className="flex flex-col gap-3">
              <Input id="point" name="titre" label="Nouveau point" required maxLength={200} />
              <Input id="minutes" name="minutes" label="Durée (minutes)" type="number" min={1} max={480} />
              <Button type="submit" className="self-start">Ajouter le point</Button>
            </form>
          )}
        </Card>
        {(ecrit || compte) && (
          <Card ombre className="flex max-w-2xl flex-col gap-4">
            <h2 className="text-2xl">Compte rendu</h2>
            {compte && <VueCompteRendu compte={compte} />}
            {ecrit && compte && compte.actions.length > 0 && (
              <form action={creerTachesDuCompteRendu.bind(null, id)}>
                <Button type="submit" variant="secondaire">Créer les {compte.actions.length} tâche(s) de ce compte rendu</Button>
              </form>
            )}
            {ecrit && <Notes reunionId={id} initiales={reunion.notes?.trim() ? reunion.notes : notesDirect} existe={!!compte} />}
          </Card>
        )}
        {ecrit && (
          <form action={supprimerReunion.bind(null, id)} className="flex flex-wrap items-center gap-3">
            <Case name="confirme" required>
              Confirmer la suppression définitive
            </Case>
            <Button type="submit" variant="secondaire">Supprimer la réunion</Button>
          </form>
        )}
      </div>
    </>
  );
}
