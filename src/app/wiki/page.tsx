import Link from "next/link";
import { Cadre } from "@/app/accueil/Cadre";
import { Badge, Button, Card, Input } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { MESSAGE_QUOTA } from "@/lib/ai";
import { GenererWiki } from "./GenererWiki";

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
    <Cadre>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-4xl">Wiki</h1>
        <div className="flex items-center gap-4">
          <Link href="/wiki/decisions" className="font-semibold underline">Frise des décisions</Link>
          {membre.role === "bureau" && <GenererWiki />}
        </div>
      </div>
      <form action="/wiki" className="mb-6 flex max-w-xl items-end gap-2">
        <div className="flex-1">
          <Input id="q" name="q" label="Rechercher dans le wiki" defaultValue={mot} placeholder="traiteur, remboursement…" />
        </div>
        <Button variant="secondaire">Chercher</Button>
        {mot && <Link href="/wiki" className="px-2 py-2 font-semibold underline">Effacer</Link>}
      </form>
      <p className="mb-2"><Link href="/wiki/export" className="font-semibold underline">Exporter le wiki (PDF, Markdown)</Link></p>
      {["bureau", "ancien"].includes(membre.role) && (
        <p className="mb-4"><Link href="/wiki/coherence" className="font-semibold underline">Vérifier la cohérence des documents</Link></p>
      )}
      {erreur && (
        <p role="alert" className="mb-4 rounded-carte border border-terracotta bg-papier p-3 text-terracotta">
          {erreur === "quota" ? MESSAGE_QUOTA : "La génération a échoué (service IA indisponible ou clé manquante). Réessaie dans un instant."}
        </p>
      )}
      {!fiches?.length && mot && <p className="text-brun/70">Aucune fiche ne correspond à « {mot} ».</p>}
      {!fiches?.length && !mot && (
        <Card className="mb-6 text-center">
          <p className="text-xl font-semibold">Le wiki est vide pour l'instant</p>
          <p className="mt-1 text-brun/70">
            {membre.role === "bureau"
              ? "Clique sur « Générer depuis les documents » : l'IA rédige procédures, contacts, partenaires et décisions."
              : "Le bureau peut le générer automatiquement depuis les documents de l'asso."}
          </p>
        </Card>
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
    </Cadre>
  );
}
