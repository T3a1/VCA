import Link from "next/link";
import { AppLayout, Badge, Button, Card, Input, Mascotte } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { LIENS } from "../wiki/liens";
import { Apercu } from "./Apercu";
import { BoutonEnvoi } from "./BoutonEnvoi";
import { creerDossier, creerDossiersParPoste, deposerFichier, telechargerFichier } from "./actions";
import { SOURCES } from "./postes";

const ERREURS: Record<string, string> = {
  droits: "Vous n'avez pas les droits pour cette action.",
  fichier: "Fichier absent ou introuvable.",
  taille: "Fichier trop lourd (4 Mo maximum).",
  format: "Format non pris en charge (PDF, DOCX, MD, TXT, export Discord JSON).",
  enregistrement: "L'enregistrement a échoué.",
  lecture: "Fichier illisible : vérifiez qu'il n'est pas abîmé ou protégé.",
  indexation: "L'indexation a échoué, réessayez dans un instant.",
};

export default async function CloudPage({
  searchParams,
}: {
  searchParams: Promise<{ asso?: string; dossier?: string; doc?: string; apercu?: string; q?: string; erreur?: string }>;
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
      <AppLayout liens={LIENS}>
        <h1 className="text-4xl">Cloud</h1>
        <p className="mt-4">Choisissez une association pour voir ses dossiers.</p>
      </AppLayout>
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
  const base = supabase
    .from("documents")
    .select("id, titre, source, created_at, masked_count")
    .eq("asso_id", assoId)
    .order("created_at", { ascending: false });
  const { data: documents, error: erreurDocs } = q
    ? await base.or(`titre.ilike.%${q}%,contenu.ilike.%${q}%`).limit(30)
    : actif
      ? await base.eq("dossier_id", actif.id)
      : { data: [], error: null };
  if (erreurDocs) throw new Error(`documents: ${erreurDocs.message}`);

  const apercuId = params.apercu ?? params.doc;
  const { data: apercu } = apercuId
    ? await supabase
        .from("documents")
        .select("id, titre, contenu, masked_count")
        .eq("id", apercuId)
        .eq("asso_id", assoId)
        .maybeSingle()
    : { data: null };
  const lienListe = `/cloud?asso=${assoId}${actif ? `&dossier=${actif.id}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  const bureau = role === "bureau";

  return (
    <AppLayout liens={LIENS}>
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

        {(actif || q) && (
          <section className="flex min-w-0 flex-col gap-3">
            {q ? (
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl">
                  {documents.length} résultat(s) pour « {q} »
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

            {bureau && !q && (
              <Card>
                <form action={deposerFichier} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="asso" value={assoId} />
                  <input type="hidden" name="dossier" value={actif.id} />
                  <Input
                    id="fichier"
                    name="fichier"
                    type="file"
                    label="Déposer un fichier (4 Mo max)"
                    accept={Object.keys(SOURCES).map((e) => `.${e}`).join(",")}
                    required
                  />
                  <BoutonEnvoi />
                </form>
              </Card>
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
                  {q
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
                </div>
                <form action={telechargerFichier} className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="asso" value={assoId} />
                  <input type="hidden" name="document" value={doc.id} />
                  <Badge ton="sauge">{doc.source}</Badge>
                  <Link href={`${lienListe}&apercu=${doc.id}`} scroll={false} className="font-semibold underline">
                    Aperçu
                  </Link>
                  <Button variant="secondaire">Télécharger</Button>
                </form>
              </Card>
            ))}
          </section>
        )}
      </div>
    </AppLayout>
  );
}
