import { notFound } from "next/navigation";
import { Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { getContexte } from "@/lib/espaces";
import { chiffresCles, phrasePitch, type StatsEspace } from "@/lib/espaces/stats";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { ongletsEspace } from "../../onglets";

export default async function Statistiques({ params }: { params: Promise<{ espace: string }> }) {
  const { espace: slug } = await params;
  const { espaces, assos, membres } = await getContexte();
  const espace = espaces.find((e) => e.slug === slug);
  if (!espace || !membres.some((m) => m.role === "admin_espace" && m.espace_id === espace.id)) notFound();
  const ids = assos.filter((a) => a.espace_id === espace.id).map((a) => a.id);
  const supabase = await createClient();
  const depuis = new Date(Date.now() - 30 * 86_400_000).toISOString();

  // Totaux seulement (head + count) : aucun nom ni contenu ne quitte la base. Table absente = 0.
  const compter = async (table: string, colonne = "asso_id", filtre?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!ids.length) return 0;
    let q = supabase.from(table).select("id", { count: "exact", head: true }).in(colonne, ids);
    if (filtre) q = filtre(q);
    const { count, error } = await q;
    if (error && !schemaAbsent(error)) throw new Error(`stats ${table}: ${error.message}`);
    return count ?? 0;
  };
  const [membresN, documents, documents30, questions, questions30, evenements, taches, tachesFaites, reunions, inscriptions] = await Promise.all([
    compter("membres"),
    compter("documents"),
    compter("documents", "asso_id", (q) => q.gte("created_at", depuis)),
    compter("assistant_retours"),
    compter("assistant_retours", "asso_id", (q) => q.gte("created_at", depuis)),
    compter("evenements"),
    compter("taches"),
    compter("taches", "asso_id", (q) => q.eq("statut", "fait")),
    compter("reunions"),
    // Les inscriptions se rattachent à l'événement : on compte celles des événements de l'espace.
    (async () => {
      if (!ids.length) return 0;
      const { count, error } = await supabase.from("inscriptions").select("id, evenements!inner(asso_id)", { count: "exact", head: true }).in("evenements.asso_id", ids);
      if (error && !schemaAbsent(error)) throw new Error(`stats inscriptions: ${error.message}`);
      return count ?? 0;
    })(),
  ]);
  const stats: StatsEspace = { assos: ids.length, membres: membresN, documents, documents30, questions, questions30, evenements, inscriptions, taches, tachesFaites, reunions };
  const chiffres = chiffresCles(stats);

  return (
    <>
      <Titre icone="personnes" sousTitre={espace.nom}>Statistiques d&apos;usage</Titre>
      <Onglets onglets={ongletsEspace(slug, true)} actif={`/espaces/${slug}/stats`} label="Espace" />
      {chiffres.length === 0 ? (
        <EtatVide>Pas encore d&apos;activité à compter.</EtatVide>
      ) : (
        <div className="flex flex-col gap-4">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {chiffres.map((c) => (
              <li key={c.libelle}>
                <Card ombre className="h-full">
                  <p className="text-4xl font-titre">{c.valeur}</p>
                  <p>{c.libelle}</p>
                  {c.detail && <p className="text-sm text-brun/70">{c.detail}</p>}
                </Card>
              </li>
            ))}
          </ul>
          <Card className="max-w-3xl">
            <h2 className="text-xl">Phrase pour le pitch</h2>
            <p className="mt-1">{phrasePitch(stats)}</p>
            <p className="mt-2 text-sm text-brun/70">Totaux anonymes : aucun nom, aucun contenu de document, uniquement des compteurs.</p>
          </Card>
        </div>
      )}
    </>
  );
}
