import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { POSTES } from "@/app/(app)/passation/postes";
import { getContexte } from "@/lib/espaces";
import { COLONNES, calculerLigne, colonneValide, trier, type EntreesAsso } from "@/lib/espaces/federation";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { ongletsEspace } from "../../onglets";

const jour = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" });

type Res = { data: Record<string, unknown>[] | null; error: { code?: string; message: string } | null };
/** Lecture seule ; une table absente compte comme vide. */
const ok = (r: Res) => {
  if (r.error && !schemaAbsent(r.error)) throw new Error(`federation: ${r.error.message}`);
  return r.data ?? [];
};

export default async function Federation({
  params,
  searchParams,
}: {
  params: Promise<{ espace: string }>;
  searchParams: Promise<{ tri?: string; sens?: string }>;
}) {
  const { espace: slug } = await params;
  const { tri, sens } = await searchParams;
  const { espaces, assos, membres } = await getContexte();
  const espace = espaces.find((e) => e.slug === slug);
  if (!espace || !membres.some((m) => m.role === "admin_espace" && m.espace_id === espace.id)) notFound();

  const annuaire = assos.filter((a) => a.espace_id === espace.id);
  const ids = annuaire.map((a) => a.id);
  const maintenant = new Date().toISOString();
  const aujourdhui = maintenant.slice(0, 10);
  let entrees: EntreesAsso[] = [];
  if (ids.length) {
    const supabase = await createClient();
    const [mem, obl, evt, docs, dossiers, wiki, taches] = await Promise.all([
      supabase.from("membres").select("user_id, asso_id").in("asso_id", ids),
      supabase.from("obligations_asso").select("asso_id, titre, echeance, fait").in("asso_id", ids),
      supabase.from("evenements").select("asso_id").in("asso_id", ids).gte("fin", maintenant),
      supabase.from("documents").select("asso_id, created_at").in("asso_id", ids),
      supabase.from("dossiers").select("asso_id, poste").in("asso_id", ids).not("poste", "is", null),
      supabase.from("wiki_fiches").select("asso_id, titre").in("asso_id", ids),
      supabase.from("taches").select("asso_id, responsable_id, statut").in("asso_id", ids),
    ]);
    const [M, O, E, D, Do, W, T] = [mem, obl, evt, docs, dossiers, wiki, taches].map((r) => ok(r as Res));
    const postes = Object.entries(POSTES).map(([cle, v]) => ({ cle, label: v.label }));
    entrees = annuaire.map((a) => ({
      id: a.id,
      nom: a.nom,
      slug: a.slug,
      type: a.type,
      membres: new Set(M.filter((x) => x.asso_id === a.id).map((x) => x.user_id)).size,
      suivi: O.filter((x) => x.asso_id === a.id).map((x) => ({
        asso_id: a.id,
        titre: String(x.titre),
        echeance: String(x.echeance),
        fait: !!x.fait,
      })),
      evenementsAVenir: E.filter((x) => x.asso_id === a.id).length,
      depots: D.filter((x) => x.asso_id === a.id).map((x) => String(x.created_at)),
      postes,
      postesAvecDossier: Do.filter((x) => x.asso_id === a.id).map((x) => String(x.poste)),
      titresWiki: W.filter((x) => x.asso_id === a.id).map((x) => String(x.titre)),
      taches: T.filter((x) => x.asso_id === a.id).map((x) => ({ responsable: !!x.responsable_id, fait: x.statut === "fait" })),
    }));
  }

  const col = colonneValide(tri);
  const desc = sens ? sens === "desc" : false;
  const lignes = trier(entrees.map((e) => calculerLigne(e, aujourdhui)), col, desc);
  const base = `/espaces/${espace.slug}/federation`;

  return (
    <>
      <Titre icone="personnes" sousTitre={`Comparatif des assos de ${espace.nom}, en lecture seule.`}>
        Fédération
      </Titre>
      <Onglets onglets={ongletsEspace(espace.slug, true)} actif={base} label="Sections de l'espace" />

      {lignes.length === 0 ? (
        <EtatVide
          className="mt-6"
          action={
            <Link href="/espaces/nouveau" className="font-semibold underline">
              Démarrer une asso
            </Link>
          }
        >
          Aucune asso dans cet espace : le comparatif apparaîtra dès la première.
        </EtatVide>
      ) : (
        <Card className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b-2 border-trait">
                {COLONNES.map((c) => {
                  const actif = c.cle === col;
                  const suivant = actif && !desc ? "desc" : "asc";
                  return (
                    <th key={c.cle} scope="col" aria-sort={actif ? (desc ? "descending" : "ascending") : "none"} className="p-2 align-bottom">
                      <Link href={`${base}?tri=${c.cle}&sens=${suivant}`} className="font-semibold underline">
                        {c.label}
                        {actif && (desc ? " ↓" : " ↑")}
                      </Link>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.id} className="border-b border-trait/30">
                  <th scope="row" className="p-2 font-normal">
                    <Link href={`/espaces/${espace.slug}/${l.slug}`} className="font-semibold underline">
                      {l.nom}
                    </Link>
                    <div className="mt-1">
                      <Badge>{l.type}</Badge>
                    </div>
                  </th>
                  <td className="p-2">{l.membres}</td>
                  <td className="p-2">{l.retards > 0 ? <Badge ton="moutarde">{l.retards} en retard</Badge> : "0"}</td>
                  <td className="p-2">{l.evenements}</td>
                  <td className="p-2">{l.preparation} %</td>
                  <td className="p-2">{l.dernierDepot ? jour.format(new Date(l.dernierDepot)) : "Aucun"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
