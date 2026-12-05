import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { formaterPeriode } from "./dates";
import { listerEvenements, membreActif, peutGerer, type Evenement } from "./donnees";

function Liste({ titre, evenements }: { titre: string; evenements: Evenement[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl text-terracotta">{titre}</h2>
      {evenements.length === 0 && <p>Aucun événement.</p>}
      {evenements.map((e) => (
        <Link key={e.id} href={`/evenements/${e.id}`}>
          <Card className="flex flex-col gap-1 hover:shadow-carte">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="min-w-0 break-words text-xl">{e.titre}</h3>
              {e.assos && <Badge ton="moutarde">{e.assos.nom}</Badge>}
            </div>
            <p className="text-sm">
              {formaterPeriode(e.debut, e.fin)}
              {e.lieu && ` · ${e.lieu}`}
            </p>
          </Card>
        </Link>
      ))}
    </section>
  );
}

export default async function PageEvenements() {
  const membre = await membreActif();
  const tous = await listerEvenements(membre.espaceId);
  const maintenant = Date.now();
  const aVenir = tous.filter((e) => Date.parse(e.fin) >= maintenant);
  const passes = tous.filter((e) => Date.parse(e.fin) < maintenant).reverse();

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">
          <span className="surligne">Événements</span>
        </h1>
        {peutGerer(membre) && (
          <Link
            href="/evenements/nouveau"
            className="rounded-bouton border border-brun bg-terracotta px-4 py-2 font-semibold text-papier shadow-carte"
          >
            Nouvel événement
          </Link>
        )}
      </header>
      <Liste titre="À venir" evenements={aVenir} />
      {passes.length > 0 && <Liste titre="Passés" evenements={passes} />}
    </div>
  );
}
