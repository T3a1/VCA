import Link from "next/link";
import { notFound } from "next/navigation";
import { AppLayout, Badge, Button, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { restaurerVersion } from "../../actions";
import { diffLignes } from "../../diff";
import { LIENS } from "../../liens";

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
    <AppLayout liens={LIENS}>
      <Link href={`/wiki/${id}`} className="text-sm underline">← {fiche.titre}</Link>
      <h1 className="mt-2 mb-2 text-4xl">Historique de la fiche</h1>
      <p className="mb-6 text-brun/80">Chaque version remplacée est conservée. Le comparatif montre ce qui a changé jusqu'à la version actuelle.</p>
      {error && <p role="alert" className="text-terracotta">L'historique n'est pas encore disponible.</p>}
      {!error && versions?.length === 0 && (
        <Card className="max-w-xl"><p className="font-semibold">Aucune version antérieure : la fiche n'a pas été modifiée.</p></Card>
      )}
      <div className="flex max-w-3xl flex-col gap-6">
        {versions?.map((v) => (
          <Card key={v.id} ombre>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="text-xl">{v.titre}</h2>
              <Badge ton={v.genere_par_ia ? "sauge" : "sable"}>{v.genere_par_ia ? "Générée par IA" : "Éditée à la main"}</Badge>
              <span className="text-sm text-brun/70">remplacée le {new Date(v.created_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            <div className="rounded-bouton border border-brun/20 p-3 font-mono text-sm">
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
    </AppLayout>
  );
}
