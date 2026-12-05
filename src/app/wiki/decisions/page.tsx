import Link from "next/link";
import { AppLayout, Badge, Card } from "@/components/ui";
import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { LIENS } from "../liens";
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
    <AppLayout liens={LIENS}>
      <Link href="/wiki" className="text-sm underline">← Wiki</Link>
      <h1 className="mt-2 mb-2 text-4xl">Frise des décisions{asso ? ` — ${asso.nom}` : ""}</h1>
      <p className="mb-6 text-brun/80">Les décisions extraites des comptes rendus, de la plus récente à la plus ancienne.</p>
      {erreur && <p role="alert" className="text-terracotta">{erreur}</p>}
      {!erreur && decisions.length === 0 && (
        <Card className="max-w-xl">
          <p className="font-semibold">Aucune décision trouvée</p>
          <p className="text-brun/70">Ajoute des comptes rendus d'assemblée générale dans le cloud pour alimenter la frise.</p>
        </Card>
      )}
      <div className="flex max-w-3xl flex-col gap-8 border-l-2 border-brun pl-6">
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
    </AppLayout>
  );
}
