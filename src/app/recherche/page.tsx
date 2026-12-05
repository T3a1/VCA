import Link from "next/link";
import { Cadre } from "@/app/accueil/Cadre";
import { Button, Card, EtatVide, Input } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive, getContexte } from "@/lib/espaces";
import { contient, extrait, nettoyer } from "@/lib/recherche/texte";
import { createClient } from "@/lib/supabase/server";

type Resultat = { href: string; titre: string; detail: string };

export default async function Recherche({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = nettoyer((await searchParams).q ?? "");
  const asso = await getAssoActive();
  await requireMember(asso?.id);

  let sections: { titre: string; resultats: Resultat[] }[] = [];
  if (asso && q.length >= 2) {
    // Client de l'utilisateur : la RLS ne renvoie que ce qu'il a le droit de lire.
    const supabase = await createClient();
    const filtre = (a: string, b: string) => `${a}.ilike.%${q}%,${b}.ilike.%${q}%`;
    const [documents, fiches, evenements, membres] = await Promise.all([
      supabase.from("documents").select("id, titre, contenu").eq("asso_id", asso.id).or(filtre("titre", "contenu")).limit(10),
      supabase.from("wiki_fiches").select("id, titre, contenu").eq("asso_id", asso.id).or(filtre("titre", "contenu")).limit(10),
      supabase
        .from("evenements")
        .select("id, titre, lieu, debut, description")
        .eq("espace_id", asso.espace_id)
        .or(`${filtre("titre", "lieu")},description.ilike.%${q}%`)
        .order("debut", { ascending: false })
        .limit(10),
      supabase.from("membres").select("id, role, poste, profiles(nom)").eq("asso_id", asso.id),
    ]);
    const erreur = documents.error ?? fiches.error ?? evenements.error ?? membres.error;
    if (erreur) throw new Error(`recherche: ${erreur.message}`);

    const { espaces } = await getContexte();
    const pageAsso = `/espaces/${espaces.find((e) => e.id === asso.espace_id)?.slug}/${asso.slug}`;
    sections = [
      {
        titre: "Documents",
        resultats: documents.data!.map((d) => ({ href: `/cloud?doc=${d.id}`, titre: d.titre, detail: extrait(d.contenu ?? "", q) })),
      },
      {
        titre: "Wiki",
        resultats: fiches.data!.map((f) => ({ href: `/wiki/${f.id}`, titre: f.titre, detail: extrait(f.contenu, q) })),
      },
      {
        titre: "Événements de l'espace",
        resultats: evenements.data!.map((e) => ({
          href: `/evenements/${e.id}`,
          titre: e.titre,
          detail: [new Date(e.debut).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" }), e.lieu].filter(Boolean).join(" · "),
        })),
      },
      {
        titre: "Membres",
        resultats: membres.data!
          .map((m) => ({
            nom: (m.profiles as unknown as { nom: string } | null)?.nom ?? "",
            detail: [m.role, m.poste?.replaceAll("_", " ")].filter(Boolean).join(" · "),
          }))
          .filter((m) => contient(`${m.nom} ${m.detail}`, q))
          .map((m) => ({ href: pageAsso, titre: m.nom, detail: m.detail })),
      },
    ].filter((s) => s.resultats.length > 0);
  }

  return (
    <Cadre>
      <h1 className="mb-2 text-4xl">Recherche</h1>
      <p className="mb-6">
        Documents, wiki, événements et membres{asso ? ` de ${asso.nom}` : ""}. Raccourci : Ctrl+K.
      </p>
      <form action="/recherche" className="mb-6 flex max-w-xl items-end gap-2">
        <div className="flex-1">
          <Input id="recherche-globale" name="q" type="search" label="Que cherches-tu ?" defaultValue={q} autoFocus />
        </div>
        <Button variant="doux">Chercher</Button>
      </form>
      {q.length === 1 && <p>Tape au moins 2 caractères.</p>}
      {q.length >= 2 && sections.length === 0 && <EtatVide>Aucun résultat pour « {q} ».</EtatVide>}
      {sections.map((s) => (
        <section key={s.titre} className="mb-6">
          <h2 className="mb-3 text-2xl">{s.titre}</h2>
          <ul className="flex flex-col gap-2">
            {s.resultats.map((r, i) => (
              <li key={`${r.href}-${i}`}>
                <Link href={r.href} className="block">
                  <Card className="hover:bg-sable">
                    <p className="font-semibold break-words">{r.titre}</p>
                    <p className="text-sm break-words">{r.detail}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Cadre>
  );
}
