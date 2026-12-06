import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { getContexte } from "@/lib/espaces";
import { ongletsEspace } from "../onglets";
import { TableauDeBord } from "../TableauDeBord";

export default async function PageEspace({ params }: { params: Promise<{ espace: string }> }) {
  const { espace: slug } = await params;
  const { espaces, assos, mesAssos, membres, active } = await getContexte();
  const espace = espaces.find((e) => e.slug === slug);
  if (!espace) notFound();
  const annuaire = assos.filter((a) => a.espace_id === espace.id);

  return (
    <>
      <Titre icone="personnes" sousTitre={espace.description}>
        {espace.nom}
      </Titre>
      <Onglets
        onglets={ongletsEspace(espace.slug, membres.some((m) => m.role === "admin_espace" && m.espace_id === espace.id))}
        actif={`/espaces/${espace.slug}`}
        label="Sections de l'espace"
      />
      {active?.espace_id === espace.id && (
        <>
          <h2 className="mt-8 text-2xl">En ce moment : {active.nom}</h2>
          <TableauDeBord assoId={active.id} />
        </>
      )}
      <h2 className="mt-8 text-2xl">Annuaire des assos</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {annuaire.map((a) => (
          <li key={a.id}>
            <Link href={`/espaces/${espace.slug}/${a.slug}`}>
              <Card ombre className="h-full">
                <div className="flex flex-wrap gap-2">
                  <Badge>{a.type}</Badge>
                  {mesAssos.some((m) => m.id === a.id) && <Badge ton="sauge">accès</Badge>}
                </div>
                <h3 className="mt-3 text-xl">{a.nom}</h3>
                <p className="mt-1 text-sm">{a.description}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
      {annuaire.length === 0 && (
        <EtatVide
          className="mt-4"
          action={
            <Link href="/espaces/nouveau" className="font-semibold underline">
              Démarrer une asso
            </Link>
          }
        >
          Aucune asso pour le moment.
        </EtatVide>
      )}
    </>
  );
}
