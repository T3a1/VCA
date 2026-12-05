import Link from "next/link";
import { AppLayout, Badge, Button, Card, Envoyer, Input } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { LIENS } from "../wiki/liens";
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
  searchParams: Promise<{ asso?: string; dossier?: string; doc?: string; erreur?: string }>;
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
  const { data: documents, error: erreurDocs } = actif
    ? await supabase
        .from("documents")
        .select("id, titre, source, created_at, masked_count")
        .eq("dossier_id", actif.id)
        .order("created_at", { ascending: false })
    : { data: [], error: null };
  if (erreurDocs) throw new Error(`documents: ${erreurDocs.message}`);

  const bureau = role === "bureau";

  return (
    <AppLayout liens={LIENS}>
      <h1 className="text-4xl">
        Cloud de <span className="surligne">passation</span>
      </h1>
      {params.erreur && ERREURS[params.erreur] && (
        <Card className="mt-4 border-terracotta text-terracotta">{ERREURS[params.erreur]}</Card>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-[18rem_1fr]">
        <section className="flex flex-col gap-3">
          {(role === "bureau" || role === "ancien") && (
            <Link href={`/cloud/acces?asso=${assoId}`} className="font-semibold underline decoration-moutarde decoration-2">
              Accès à transmettre
            </Link>
          )}
          <h2 className="text-xl">Dossiers</h2>
          {dossiers.length === 0 && <p>Aucun dossier accessible.</p>}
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

        {actif && (
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="mr-2 text-xl">{actif.nom}</h2>
              {(actif.roles_lecture as string[]).map((r) => (
                <Badge key={r}>{r}</Badge>
              ))}
            </div>

            {bureau && (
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
                  <Envoyer enCours="Analyse du fichier…">Envoyer</Envoyer>
                </form>
              </Card>
            )}

            {documents.length === 0 && <p>Aucun fichier dans ce dossier.</p>}
            {documents.map((doc) => (
              <Card
                key={doc.id}
                ombre={doc.id === params.doc}
                className={`flex items-center justify-between gap-4 ${doc.id === params.doc ? "border-2 border-terracotta" : ""}`}
              >
                <div>
                  <p className="font-semibold">{doc.titre}</p>
                  <p className="text-sm">
                    Ajouté le {new Date(doc.created_at).toLocaleDateString("fr-FR")}
                    {doc.masked_count > 0 && ` · ${doc.masked_count} élément(s) masqué(s)`}
                  </p>
                </div>
                <form action={telechargerFichier} className="flex items-center gap-3">
                  <input type="hidden" name="asso" value={assoId} />
                  <input type="hidden" name="document" value={doc.id} />
                  <Badge ton="sauge">{doc.source}</Badge>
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
