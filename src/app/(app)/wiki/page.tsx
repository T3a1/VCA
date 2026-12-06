import Link from "next/link";
import { Alerte, Badge, Button, Card, EtatVide, Input, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { MESSAGE_QUOTA } from "@/lib/ai";
import { GenererWiki } from "./GenererWiki";
import { ongletsWiki } from "./onglets";

const CATEGORIES = [
  { cle: "procedure", label: "Procédures" },
  { cle: "contact", label: "Contacts" },
  { cle: "partenaire", label: "Partenaires" },
  { cle: "decision", label: "Décisions" },
] as const;

export default async function Wiki({ searchParams }: { searchParams: Promise<{ erreur?: string; q?: string }> }) {
  const { erreur, q: recherche } = await searchParams;
  const mot = (recherche ?? "").trim().replace(/[%,()]/g, " ").slice(0, 60);
  const membre = await requireMember((await getAssoActive())?.id);
  const supabase = await createClient();
  let requete = supabase.from("wiki_fiches").select("id, categorie, titre, genere_par_ia").order("titre");
  if (mot) requete = requete.or(`titre.ilike.%${mot}%,contenu.ilike.%${mot}%`);
  if (membre.assoId) requete = requete.eq("asso_id", membre.assoId);
  const { data: fiches } = await requete;

  return (
    <>
      <Titre
        icone="livre"
        sousTitre="Procédures, contacts, partenaires et décisions de l'asso, avec leurs sources."
        actions={
          membre.role === "bureau" || membre.role === "ancien" ? (
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/wiki/nouvelle" className="font-semibold underline">Nouvelle fiche</Link>
              {membre.role === "bureau" && <GenererWiki />}
            </div>
          ) : undefined
        }
      >
        Wiki
      </Titre>
      <Onglets onglets={ongletsWiki(membre.role)} actif="/wiki" label="Sections du wiki" />
      <form action="/wiki" className="mb-6 flex max-w-xl items-end gap-2">
        <div className="flex-1">
          <Input id="q" name="q" label="Rechercher dans le wiki" defaultValue={mot} placeholder="traiteur, remboursement…" />
        </div>
        <Button variant="secondaire">Chercher</Button>
        {mot && <Link href="/wiki" className="px-2 py-2 font-semibold underline">Effacer</Link>}
      </form>
      {erreur && (
        <Alerte ton="erreur" className="mb-4">
          {erreur === "quota" ? MESSAGE_QUOTA : "La génération a échoué (service IA indisponible ou clé manquante). Réessaie dans un instant."}
        </Alerte>
      )}
      {!fiches?.length && mot && <EtatVide>Aucune fiche ne correspond à « {mot} ».</EtatVide>}
      {!fiches?.length && !mot && (
        <EtatVide>
          {membre.role === "bureau"
            ? "Le wiki est vide. Clique sur « Générer depuis les documents » : l'IA rédige procédures, contacts, partenaires et décisions."
            : "Le wiki est vide. Le bureau peut le générer automatiquement depuis les documents de l'asso."}
        </EtatVide>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        {CATEGORIES.map(({ cle, label }) => {
          const liste = fiches?.filter((f) => f.categorie === cle) ?? [];
          if (!liste.length) return null;
          return (
            <Card key={cle} ombre>
              <h2 className="mb-3 text-2xl">{label}</h2>
              <ul className="flex flex-col gap-2">
                {liste.map((f) => (
                  <li key={f.id} className="flex items-center gap-2">
                    <Link href={`/wiki/${f.id}`} className="font-semibold underline decoration-moutarde decoration-2">
                      {f.titre}
                    </Link>
                    {f.genere_par_ia && <Badge ton="sauge">IA</Badge>}
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </>
  );
}
