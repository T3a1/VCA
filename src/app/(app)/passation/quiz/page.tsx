import Link from "next/link";
import { Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { POSTES } from "../postes";
import { ONGLETS_PASSATION } from "../onglets";
import { fichesDuPoste } from "./fiches";
import { Quiz } from "./Quiz";

export default async function PageQuiz({ searchParams }: { searchParams: Promise<{ poste?: string }> }) {
  const { poste: demande } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const peut = !!m.assoId && (m.role === "bureau" || m.role === "ancien");
  const entete = (
    <>
      <Titre icone="coche" sousTitre="Vérifie que tu as bien compris ton poste : 5 questions tirées de ses fiches, corrigées avec leur source.">
        Quiz de prise de poste
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation/quiz" label="Passation" />
    </>
  );
  if (!peut) return <>{entete}<EtatVide>Réservé au bureau et aux anciens.</EtatVide></>;

  const supabase = await createClient();
  const postes = await Promise.all(
    Object.entries(POSTES).map(async ([cle, p]) => ({ cle, label: p.label, nbFiches: (await fichesDuPoste(supabase, m.assoId!, cle)).length })),
  );
  const choisi = postes.find((p) => p.cle === demande);

  return (
    <>
      {entete}
      <div className="flex max-w-3xl flex-col gap-6">
        <nav aria-label="Choisir un poste" className="flex flex-wrap gap-2">
          {postes.map((p) => (
            <Link
              key={p.cle}
              href={`/passation/quiz?poste=${p.cle}`}
              aria-current={p.cle === choisi?.cle ? "page" : undefined}
              className={`rounded-bouton border px-3 py-1.5 font-semibold ${p.cle === choisi?.cle ? "border-trait bg-moutarde" : "border-trait/40 hover:bg-sable"}`}
            >
              {p.label}
            </Link>
          ))}
        </nav>

        {!choisi && (
          <Card>
            <p>Choisis le poste que tu prends pour lancer le quiz.</p>
            <ul className="mt-3 flex flex-col gap-1 text-sm">
              {postes.map((p) => (
                <li key={p.cle} className="flex items-center gap-2">
                  <span className="font-semibold">{p.label}</span>
                  <Badge ton={p.nbFiches > 0 ? "sauge" : "sable"}>{p.nbFiches > 0 ? `${p.nbFiches} fiche${p.nbFiches > 1 ? "s" : ""}` : "Pas de fiche"}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {choisi && choisi.nbFiches === 0 && (
          <EtatVide
            action={
              <Link href="/passation" className="font-semibold underline">
                Ouvrir les postes
              </Link>
            }
          >
            Le poste de {choisi.label} n&apos;a pas encore de fiche : fais l&apos;entretien avec le sortant et génère la fiche de poste, le quiz s&apos;appuiera dessus.
          </EtatVide>
        )}

        {choisi && choisi.nbFiches > 0 && <Quiz key={choisi.cle} poste={choisi.cle} label={choisi.label} />}
      </div>
    </>
  );
}
