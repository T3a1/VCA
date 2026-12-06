import Link from "next/link";
import { Alerte, Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { ongletsWiki } from "../onglets";
import { extraireDecisions, type Decision } from "./extraction";

export default async function Decisions() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  let decisions: Decision[] = [];
  let erreur = "";
  if (m.assoId) {
    try {
      decisions = await extraireDecisions(m.assoId);
    } catch (e) {
      erreur = e instanceof QuotaError ? MESSAGE_QUOTA : "L'extraction est indisponible, réessaie dans un instant.";
    }
  }
  const annees = [...new Set(decisions.map((d) => d.date.slice(0, 4) || "Sans date"))];

  return (
    <>
      <Titre icone="livre" sousTitre="Les décisions extraites des comptes rendus, de la plus récente à la plus ancienne.">
        {`Frise des décisions${asso ? ` — ${asso.nom}` : ""}`}
      </Titre>
      <Onglets onglets={ongletsWiki(m.role)} actif="/wiki/decisions" label="Sections du wiki" />
      {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
      {!erreur && decisions.length === 0 && (
        <EtatVide
          action={
            <Link href="/cloud" className="font-semibold underline">
              Ouvrir le cloud
            </Link>
          }
        >
          Aucune décision trouvée : ajoute des comptes rendus d'assemblée générale dans le cloud pour alimenter la frise.
        </EtatVide>
      )}
      <div className="flex max-w-3xl flex-col gap-8 border-l-2 border-trait pl-6">
        {annees.map((annee) => (
          <section key={annee}>
            <h2 className="mb-3 text-3xl">{annee}</h2>
            <ul className="flex flex-col gap-3">
              {decisions
                .filter((d) => (d.date.slice(0, 4) || "Sans date") === annee)
                .map((d, i) => (
                  <li key={i}>
                    <Card>
                      <p>{d.texte}</p>
                      <Link href={`/cloud?doc=${d.documentId}`} className="mt-2 inline-block underline decoration-moutarde decoration-2">
                        <Badge ton="sable">{d.documentTitre}</Badge>
                      </Link>
                    </Card>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
