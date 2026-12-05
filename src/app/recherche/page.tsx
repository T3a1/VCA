import Link from "next/link";
import { Cadre } from "@/app/accueil/Cadre";
import { Button, Card, EtatVide, Input } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { nettoyer } from "@/lib/recherche/texte";
import { chercher } from "./donnees";

export default async function Recherche({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = nettoyer((await searchParams).q ?? "");
  const asso = await getAssoActive();
  await requireMember(asso?.id);

  const sections = asso && q.length >= 2 ? await chercher(asso, q) : [];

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
