import Link from "next/link";
import { EtatVide, Onglets } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { ongletsWiki } from "../onglets";
import { CATEGORIES, fichesPourExport } from "./donnees";
import { Imprimer } from "./Imprimer";

export const metadata = { title: "Export du wiki" };

/** Page imprimable : le PDF est produit par la boîte d'impression du navigateur ; le Markdown se télécharge. */
export default async function ExportWiki() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const fiches = m.assoId ? await fichesPourExport(m.assoId) : [];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Onglets onglets={ongletsWiki(m.role)} actif="/wiki/export" label="Sections du wiki" />
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p>Le PDF passe par la boîte d'impression de ton navigateur ; le Markdown se télécharge.</p>
        <div className="flex gap-2">
          <a href="/wiki/export/markdown" download className="inline-flex items-center rounded-bouton border border-trait bg-papier px-4 py-2 font-semibold hover:bg-sable">
            Télécharger en Markdown
          </a>
          <Imprimer />
        </div>
      </div>
      {/* <h1> et non <Titre> : la feuille d'impression masque les <header>, et le titre doit figurer sur le papier. */}
      <h1 className="text-4xl">Wiki{asso ? ` — ${asso.nom}` : ""}</h1>
      {fiches.length === 0 && (
        <EtatVide
          action={
            <Link href="/wiki" className="font-semibold underline">
              Aller aux fiches
            </Link>
          }
        >
          Aucune fiche à exporter : génère d'abord le wiki.
        </EtatVide>
      )}
      {CATEGORIES.map(({ cle, label }) => {
        const liste = fiches.filter((f) => f.categorie === cle);
        if (!liste.length) return null;
        return (
          <section key={cle} className="flex flex-col gap-4 border-t border-trait pt-4">
            <h2 className="text-3xl text-terracotta">{label}</h2>
            {liste.map((f) => (
              <article key={f.id} className="break-inside-avoid">
                <h3 className="text-xl">{f.titre}</h3>
                <p className="whitespace-pre-wrap">{f.contenu}</p>
                {f.sources.length > 0 && <p className="mt-1 text-sm text-brun/70">Sources : {f.sources.join(", ")}</p>}
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}
