import Link from "next/link";
import { Alerte, Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { detecterContradictions, MESSAGE_QUOTA, QuotaError, type Contradiction } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { ongletsWiki } from "../onglets";

export default async function Coherence() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const autorise = !!m.assoId && (m.role === "bureau" || m.role === "ancien");
  let trouvees: Contradiction[] = [];
  let erreur = "";
  if (autorise) {
    try {
      trouvees = await detecterContradictions(m.assoId!, m.role);
    } catch (e) {
      erreur = e instanceof QuotaError ? MESSAGE_QUOTA : "L'analyse est indisponible, réessaie dans un instant.";
    }
  }

  return (
    <>
      <Titre icone="livre" sousTitre="L'IA compare montants, dates et noms entre les documents et signale ce qui ne colle pas.">
        Cohérence des documents
      </Titre>
      <Onglets onglets={ongletsWiki(m.role)} actif="/wiki/coherence" label="Sections du wiki" />
      {!autorise && <EtatVide>Cette analyse est réservée au bureau et aux anciens.</EtatVide>}
      {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
      {autorise && !erreur && trouvees.length === 0 && <EtatVide>Aucune contradiction détectée entre les documents.</EtatVide>}
      <div className="flex max-w-3xl flex-col gap-4">
        {trouvees.map((c, i) => (
          <Card key={i} ombre>
            <h2 className="mb-2 text-xl">{c.sujet}</h2>
            <ul className="mb-2 flex flex-col gap-1">
              {c.versions.map((v) => (
                <li key={v.documentId}>
                  <Link href={`/cloud?doc=${v.documentId}`} className="underline decoration-moutarde decoration-2">
                    <Badge ton="sable">{v.titre}</Badge>
                  </Link>{" "}
                  <span className="font-semibold">{v.valeur}</span>
                </li>
              ))}
            </ul>
            {c.explication && <p className="text-sm text-brun/70">{c.explication}</p>}
          </Card>
        ))}
      </div>
    </>
  );
}
