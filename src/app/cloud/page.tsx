import Link from "next/link";
import { Cadre } from "@/app/accueil/Cadre";
import { Badge, Button, Card, Input, Mascotte } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { Apercu } from "./Apercu";
import { Depot } from "./Depot";
import { Filtres } from "./Filtres";
import { Gerer } from "./Gerer";
import { creerDossier, creerDossiersParPoste, telechargerFichier } from "./actions";
import { ERREURS, POSTES } from "./postes";

export default async function CloudPage({
  searchParams,
}: {
  searchParams: Promise<{ asso?: string; dossier?: string; doc?: string; apercu?: string; q?: string; erreur?: string; annee?: string; poste?: string; type?: string; etiquette?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  // `?doc=` (sources du wiki et de l'assistant) : ouvre le dossier du document. La RLS filtre.
  const { data: cible } = params.doc
    ? await supabase.from("documents").select("asso_id, dossier_id").eq("id", params.doc).maybeSingle()
    : { data: null };
  const membre = await requireMember(cible?.asso_id ?? params.asso ?? (await getAssoActive())?.id);
  const { assoId, role } = membre;

  if (!assoId) {
    return (
      <Cadre>
        <h1 className="text-4xl">Cloud</h1>
        <p className="mt-4">Choisissez une association pour voir ses dossiers.</p>
      </Cadre>
    );
  }

  const { data: dossiers, error } = await supabase
    .from("dossiers")
    .select("id, nom, poste, roles_lecture")
    .eq("asso_id", assoId)
    .order("nom");
  if (error) throw new Error(`dossiers: ${error.message}`);

  const actif = dossiers.find((d) => d.id === (cible?.dossier_id ?? params.dossier)) ?? dossiers[0];
  // Caractères réservés par le filtre PostgREST retirés de la recherche.
  const q = (params.q ?? "").replace(/[,()"\\%*]/g, " ").trim();

  // Valeurs proposées par les filtres. Étiquettes absentes tant que la migration n'est pas appliquée.
  const [dates, marques] = await Promise.all([
    supabase.from("documents").select("source, date_doc, created_at").eq("asso_id", assoId),
    supabase.from("documents").select("id, etiquettes").eq("asso_id", assoId).neq("etiquettes", "{}"),
  ]);
  const etiquettes = new Map((marques.data ?? []).map((d) => [d.id as string, d.etiquettes as string[]]));
  const uniques = (valeurs: string[]) => [...new Set(valeurs)].sort();
  const options = (valeurs: string[]) => valeurs.map((v) => ({ valeur: v, nom: v }));

  const filtres = {
    annee: /^\d{4}$/.test(params.annee ?? "") ? params.annee! : "",
    poste: POSTES.some((p) => p.poste === params.poste) ? params.poste! : "",
    type: (dates.data ?? []).some((d) => d.source === params.type) ? params.type! : "",
    etiquette: params.etiquette ?? "",
  };
  const filtre = Object.values(filtres).some(Boolean);
  // Recherche ou filtre : tous les dossiers lisibles, pas seulement le dossier ouvert.
  const liste = Boolean(q) || filtre;

  let base = supabase
    .from("documents")
    .select("id, titre, source, created_at, masked_count, dossier_id")
    .eq("asso_id", assoId)
    .order("created_at", { ascending: false });
  if (q) base = base.or(`titre.ilike.%${q}%,contenu.ilike.%${q}%`);
  if (filtres.annee) {
    // Date du document si elle est connue, sinon date de dépôt.
    const a = Number(filtres.annee);
    base = base.or(
      `and(date_doc.gte.${a}-01-01,date_doc.lt.${a + 1}-01-01),` +
        `and(date_doc.is.null,created_at.gte.${a}-01-01,created_at.lt.${a + 1}-01-01)`,
    );
  }
  if (filtres.poste) base = base.in("dossier_id", dossiers.filter((d) => d.poste === filtres.poste).map((d) => d.id));
  if (filtres.type) base = base.eq("source", filtres.type);
  if (filtres.etiquette) base = base.contains("etiquettes", [filtres.etiquette]);
  const { data: documents, error: erreurDocs } = liste
    ? await base.limit(50)
    : actif
      ? await base.eq("dossier_id", actif.id)
      : { data: [], error: null };
  if (erreurDocs) throw new Error(`documents: ${erreurDocs.message}`);

  // Erreur ignorée : tant que la migration n'est pas appliquée, la liste s'affiche sans historique.
  const { data: versions } = documents.length
    ? await supabase
        .from("document_versions")
        .select("id, document_id, titre, remplace_le")
        .in("document_id", documents.map((d) => d.id))
        .order("remplace_le", { ascending: false })
    : { data: [] };

  const apercuId = params.apercu ?? params.doc;
  const { data: apercu } = apercuId
    ? await supabase
        .from("documents")
        .select("id, titre, contenu, masked_count")
        .eq("id", apercuId)
        .eq("asso_id", assoId)
        .maybeSingle()
    : { data: null };
  const criteres = new URLSearchParams({ asso: assoId });
  if (actif) criteres.set("dossier", actif.id);
  for (const [nom, valeur] of Object.entries({ q, ...filtres })) if (valeur) criteres.set(nom, valeur);
  const lienListe = `/cloud?${criteres}`;

  const bureau = role === "bureau";

  return (
    <Cadre>
      <h1 className="text-3xl md:text-4xl">
        Cloud de <span className="surligne">passation</span>
      </h1>
      {params.erreur && ERREURS[params.erreur] && (
        <Card className="mt-4 border-terracotta text-terracotta">{ERREURS[params.erreur]}</Card>
      )}

      <form action="/cloud" className="mt-6 flex flex-wrap items-end gap-2">
        <input type="hidden" name="asso" value={assoId} />
        {actif && <input type="hidden" name="dossier" value={actif.id} />}
        <Input id="q" name="q" type="search" label="Rechercher dans les documents" defaultValue={q} />
        <Button variant="doux">Rechercher</Button>
      </form>

      <Filtres
        assoId={assoId}
        q={q}
        actifs={filtres}
        champs={[
          {
            nom: "annee",
            label: "Année",
            options: options(uniques((dates.data ?? []).map((d) => String(d.date_doc ?? d.created_at).slice(0, 4))).reverse()),
          },
          {
            nom: "poste",
            label: "Poste",
            options: POSTES.filter((p) => dossiers.some((d) => d.poste && d.poste === p.poste)).map((p) => ({
              valeur: p.poste!,
              nom: p.nom,
            })),
          },
          { nom: "type", label: "Type", options: options(uniques((dates.data ?? []).map((d) => d.source as string))) },
          { nom: "etiquette", label: "Étiquette", options: options(uniques([...etiquettes.values()].flat())) },
        ]}
      />

      <div className="mt-6 grid gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
        <section className="flex flex-col gap-3">
          {(role === "bureau" || role === "ancien") && (
            <Link href={`/cloud/acces?asso=${assoId}`} className="font-semibold underline decoration-moutarde decoration-2">
              Accès à transmettre
            </Link>
          )}
          <h2 className="text-xl">Dossiers</h2>
          {dossiers.length === 0 && (
            <p>{bureau ? "Aucun dossier : créez ceux des postes ci-dessous." : "Aucun dossier accessible."}</p>
          )}
          {dossiers.map((d) => (
            <Link
              key={d.id}
              href={`/cloud?asso=${assoId}&dossier=${d.id}`}
              className={`rounded-bouton border border-brun px-3 py-2 font-semibold ${
                d.id === actif?.id ? "bg-moutarde" : "bg-papier hover:bg-sable"
              }`}
            >
              {d.nom}
            </Link>
          ))}

          {bureau && (
            <Card className="flex flex-col gap-3">
              <form action={creerDossiersParPoste}>
                <input type="hidden" name="asso" value={assoId} />
                <Button variant="doux" className="w-full">
                  Créer les dossiers par poste
                </Button>
              </form>
              <form action={creerDossier} className="flex flex-col gap-2">
                <input type="hidden" name="asso" value={assoId} />
                <Input id="nom" name="nom" label="Nouveau dossier" required />
                <label className="flex gap-2 text-sm">
                  <input type="checkbox" name="ancien" defaultChecked /> Lisible par les anciens
                </label>
                <label className="flex gap-2 text-sm">
                  <input type="checkbox" name="membre" /> Lisible par les membres
                </label>
                <Button variant="secondaire">Créer</Button>
              </form>
            </Card>
          )}
        </section>

        {(actif || liste) && (
          <section className="flex min-w-0 flex-col gap-3">
            {liste ? (
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl">
                  {documents.length} résultat(s){q && ` pour « ${q} »`}
                </h2>
                <Link href={`/cloud?asso=${assoId}`} className="font-semibold underline">
                  Effacer
                </Link>
              </div>
            ) : (
              actif && (
                <>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="mr-2 text-xl">{actif.nom}</h2>
              {(actif.roles_lecture as string[]).map((r) => (
                <Badge key={r}>{r}</Badge>
              ))}
            </div>

            {bureau && (
              <Depot key={actif.id} assoId={assoId} dossierId={actif.id} />
            )}

                </>
              )
            )}

            {apercu && (
              <Apercu titre={apercu.titre} contenu={apercu.contenu ?? ""} masques={apercu.masked_count} fermer={lienListe} />
            )}

            {documents.length === 0 && (
              <Card className="flex flex-col items-center gap-3 text-center">
                <Mascotte className="w-28" />
                <p>
                  {liste
                    ? "Aucun document ne correspond à cette recherche."
                    : bureau
                      ? "Dossier vide : déposez un fichier, les données sensibles seront masquées automatiquement."
                      : "Aucun fichier dans ce dossier pour le moment."}
                </p>
              </Card>
            )}
            {documents.map((doc) => (
              <Card
                key={doc.id}
                ombre={doc.id === apercuId}
                className={`flex flex-wrap items-center justify-between gap-4 ${doc.id === apercuId ? "border-2 border-terracotta" : ""}`}
              >
                <div className="min-w-0">
                  <p className="font-semibold break-words">{doc.titre}</p>
                  <p className="text-sm">
                    Ajouté le {new Date(doc.created_at).toLocaleDateString("fr-FR")}
                    {doc.masked_count > 0 && ` · ${doc.masked_count} élément(s) masqué(s)`}
                  </p>
                  {etiquettes.has(doc.id) && (
                    <p className="mt-1 flex flex-wrap gap-1">
                      {etiquettes.get(doc.id)!.map((e) => (
                        <Link key={e} href={`/cloud?asso=${assoId}&etiquette=${encodeURIComponent(e)}`}>
                          <Badge>{e}</Badge>
                        </Link>
                      ))}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                <form action={telechargerFichier} className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="asso" value={assoId} />
                  <input type="hidden" name="document" value={doc.id} />
                  <Badge ton="sauge">{doc.source}</Badge>
                  <Link href={`${lienListe}&apercu=${doc.id}`} scroll={false} className="font-semibold underline">
                    Aperçu
                  </Link>
                  <Button variant="secondaire">Télécharger</Button>
                </form>
                {bureau && (
                  <Gerer
                    assoId={assoId}
                    document={{ id: doc.id, titre: doc.titre, dossierId: doc.dossier_id, etiquettes: etiquettes.get(doc.id) ?? [] }}
                    dossiers={dossiers.map(({ id, nom }) => ({ id, nom }))}
                  />
                )}
                </div>
                {versions?.some((v) => v.document_id === doc.id) && (
                  <details className="w-full text-sm">
                    <summary className="cursor-pointer font-semibold underline">Versions précédentes</summary>
                    <ul className="mt-2 flex flex-col gap-2">
                      {versions
                        .filter((v) => v.document_id === doc.id)
                        .map((v) => (
                          <li key={v.id} className="border-t border-sable pt-2">
                            <form action={telechargerFichier} className="flex flex-wrap items-center justify-between gap-2">
                              <input type="hidden" name="asso" value={assoId} />
                              <input type="hidden" name="version" value={v.id} />
                              <span className="min-w-0 break-words">
                                {v.titre} · remplacée le {new Date(v.remplace_le).toLocaleDateString("fr-FR")}
                              </span>
                              <Button variant="secondaire">Télécharger</Button>
                            </form>
                          </li>
                        ))}
                    </ul>
                  </details>
                )}
              </Card>
            ))}
          </section>
        )}
      </div>
    </Cadre>
  );
}
