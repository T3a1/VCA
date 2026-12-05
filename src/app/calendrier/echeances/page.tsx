import Link from "next/link";
import { Cadre } from "@/app/accueil/Cadre";
import { Badge, Button, Card } from "@/components/ui";
import { extraireEcheances, MESSAGE_QUOTA, QuotaError, type EcheanceProposee } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { validerEcheance } from "./actions";

export default async function Echeances({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur: echec } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const autorise = !!m.assoId && (m.role === "bureau" || m.role === "ancien");
  let propositions: EcheanceProposee[] = [];
  let erreur = "";
  if (autorise) {
    try {
      propositions = await extraireEcheances(m.assoId!, m.role);
    } catch (e) {
      erreur = e instanceof QuotaError ? MESSAGE_QUOTA : "L'analyse est indisponible, réessaie dans un instant.";
    }
  }

  return (
    <Cadre>
      <Link href="/calendrier/obligations" className="text-sm underline">← Obligations</Link>
      <h1 className="mt-2 mb-2 text-4xl">Échéances trouvées dans les documents</h1>
      <p className="mb-6 text-brun/80">L'IA a repéré ces dates dans vos documents. Valide celles qui comptent : elles rejoignent le suivi des obligations.</p>
      {!autorise && <p>Réservé au bureau et aux anciens.</p>}
      {(erreur || echec) && <p role="alert" className="mb-4 text-terracotta">{erreur || "L'échéance n'a pas pu être ajoutée."}</p>}
      {autorise && !erreur && propositions.length === 0 && (
        <Card className="max-w-xl"><p className="font-semibold">Aucune nouvelle échéance à valider.</p></Card>
      )}
      <ul className="flex max-w-3xl flex-col gap-3">
        {propositions.map((p) => (
          <li key={`${p.echeance}/${p.titre}`}>
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{new Date(p.echeance).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })} · {p.titre}</p>
                {p.extrait && <p className="text-sm text-brun/70">« {p.extrait} »</p>}
                <Link href={`/cloud?doc=${p.documentId}`} className="mt-1 inline-block underline decoration-moutarde decoration-2">
                  <Badge ton="sable">{p.documentTitre}</Badge>
                </Link>
              </div>
              {m.role === "bureau" && (
                <form action={validerEcheance}>
                  <input type="hidden" name="titre" value={p.titre} />
                  <input type="hidden" name="echeance" value={p.echeance} />
                  <Button variant="doux" className="px-3 py-1">Ajouter au suivi</Button>
                </form>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </Cadre>
  );
}
