import Link from "next/link";
import { Alerte, Badge, Button, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { extraireEcheances, MESSAGE_QUOTA, QuotaError, type EcheanceProposee } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { ONGLETS_CALENDRIER } from "../onglets";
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
    <>
      <Titre icone="calendrier" sousTitre="L'IA a repéré ces dates dans tes documents. Valide celles qui comptent : elles rejoignent le suivi des obligations.">
        Échéances trouvées dans les documents
      </Titre>
      <Onglets label="Calendrier" onglets={ONGLETS_CALENDRIER} actif="/calendrier/echeances" />
      {!autorise && <EtatVide className="max-w-xl">Réservé au bureau et aux anciens.</EtatVide>}
      {(erreur || echec) && <Alerte ton="erreur" className="mb-4">{erreur || "L'échéance n'a pas pu être ajoutée."}</Alerte>}
      {autorise && !erreur && propositions.length === 0 && <EtatVide className="max-w-xl">Aucune nouvelle échéance à valider.</EtatVide>}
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
    </>
  );
}
