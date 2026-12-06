import Link from "next/link";
import { notFound } from "next/navigation";
import { Alerte, Badge, Button, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { restaurerVersion } from "../../actions";
import { diffLignes } from "../../diff";
import { ongletsWiki } from "../../onglets";

export default async function Versions({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const membre = await requireMember();
  const supabase = await createClient();
  const { data: fiche } = await supabase.from("wiki_fiches").select("id, titre, contenu").eq("id", id).maybeSingle();
  if (!fiche) notFound();
  const { data: versions, error } = await supabase
    .from("wiki_versions")
    .select("id, titre, contenu, genere_par_ia, created_at")
    .eq("fiche_id", id)
    .order("created_at", { ascending: false })
    .limit(20);
  const peutRestaurer = ["bureau", "ancien"].includes(membre.role);
  const classes = { "+": "bg-sauge/30", "-": "bg-terracotta/20 line-through", "=": "" } as const;

  return (
    <>
      <Titre icone="livre" sousTitre="Chaque version remplacée est conservée. Le comparatif montre ce qui a changé jusqu'à la version actuelle.">
        Historique de la fiche
      </Titre>
      <Onglets onglets={ongletsWiki(membre.role)} actif="/wiki" label="Sections du wiki" />
      <p className="mb-4">
        <Link href={`/wiki/${id}`} className="font-semibold underline">← {fiche.titre}</Link>
      </p>
      {error && <Alerte ton="erreur">L'historique n'est pas encore disponible.</Alerte>}
      {!error && versions?.length === 0 && <EtatVide>Aucune version antérieure : la fiche n'a pas été modifiée.</EtatVide>}
      <div className="flex max-w-3xl flex-col gap-6">
        {versions?.map((v) => (
          <Card key={v.id} ombre>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="text-xl">{v.titre}</h2>
              <Badge ton={v.genere_par_ia ? "sauge" : "sable"}>{v.genere_par_ia ? "Générée par IA" : "Éditée à la main"}</Badge>
              <span className="text-sm text-brun/70">remplacée le {new Date(v.created_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            <div className="rounded-bouton border border-trait/20 p-3 font-mono text-sm">
              {diffLignes(v.contenu, fiche.contenu).map((l, i) => (
                <p key={i} className={`whitespace-pre-wrap ${classes[l.type]}`}>
                  {l.type === "=" ? "  " : `${l.type} `}{l.texte || " "}
                </p>
              ))}
            </div>
            {peutRestaurer && (
              <form action={restaurerVersion.bind(null, v.id)} className="mt-3">
                <Button variant="secondaire" className="px-3 py-1">Restaurer cette version</Button>
              </form>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
