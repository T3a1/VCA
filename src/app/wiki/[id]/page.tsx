import Link from "next/link";
import { notFound } from "next/navigation";
import { Cadre } from "@/app/accueil/Cadre";
import { Badge, Button, Card, Input } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { enregistrerFiche } from "../actions";

export default async function Fiche({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edition?: string }>;
}) {
  const [{ id }, { edition }] = await Promise.all([params, searchParams]);
  await requireMember();
  const supabase = await createClient();

  const { data: fiche } = await supabase.from("wiki_fiches").select("*").eq("id", id).maybeSingle();
  if (!fiche) notFound();
  const membre = await requireMember(fiche.asso_id);

  // La colonne resume vient de la migration T107 : sans elle, on retombe sur les titres seuls.
  type DocSource = { id: string; titre: string; resume?: string | null };
  let docs: DocSource[] = [];
  if (fiche.sources?.length) {
    const avecResume = await supabase.from("documents").select("id, titre, resume").in("id", fiche.sources);
    docs = avecResume.error
      ? ((await supabase.from("documents").select("id, titre").in("id", fiche.sources)).data ?? [])
      : (avecResume.data ?? []);
  }

  const peutEditer = ["bureau", "ancien"].includes(membre.role);
  const enEdition = peutEditer && edition === "1";

  return (
    <Cadre>
      <Link href="/wiki" className="text-sm underline">← Wiki</Link>
      <div className="mt-2 mb-6 flex items-center gap-3">
        <h1 className="text-4xl">{fiche.titre}</h1>
        {fiche.genere_par_ia && <Badge ton="sauge">Généré par IA</Badge>}
      </div>

      {enEdition ? (
        <form action={enregistrerFiche} className="flex max-w-3xl flex-col gap-4">
          <input type="hidden" name="id" value={fiche.id} />
          <Input id="titre" name="titre" label="Titre" defaultValue={fiche.titre} required />
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Contenu (markdown)
            <textarea
              name="contenu"
              defaultValue={fiche.contenu}
              rows={16}
              className="rounded-bouton border border-brun bg-papier px-3 py-2 font-normal focus:outline-2 focus:outline-moutarde"
            />
          </label>
          <div className="flex gap-2">
            <Button>Enregistrer</Button>
            <Link href={`/wiki/${fiche.id}`} className="px-4 py-2 font-semibold underline">Annuler</Link>
          </div>
        </form>
      ) : (
        <div className="flex max-w-3xl flex-col gap-4">
          <Card ombre>
            <p className="whitespace-pre-wrap">{fiche.contenu}</p>
          </Card>
          {!!docs?.length && (
            <Card>
              <h2 className="mb-2 text-xl">Sources</h2>
              <ul className="flex flex-col gap-3">
                {docs.map((d) => (
                  <li key={d.id}>
                    <Link href={`/cloud?doc=${d.id}`}>
                      <Badge ton="sable">{d.titre}</Badge>
                    </Link>
                    {d.resume && <p className="mt-1 text-sm text-brun/70">{d.resume}</p>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Link
            href={`/assistant?q=${encodeURIComponent(`À propos de « ${fiche.titre} » : `)}`}
            className="font-semibold text-terracotta underline"
          >
            Demander à l&apos;assistant
          </Link>
          {peutEditer && (
            <Link href={`/wiki/${fiche.id}?edition=1`} className="font-semibold underline">Modifier la fiche</Link>
          )}
        </div>
      )}
    </Cadre>
  );
}
