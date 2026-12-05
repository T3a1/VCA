import Link from "next/link";
import { AppLayout, Badge, Card } from "@/components/ui";
import { detecterContradictions, MESSAGE_QUOTA, QuotaError, type Contradiction } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { LIENS } from "../liens";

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
    <AppLayout liens={LIENS}>
      <Link href="/wiki" className="text-sm underline">← Wiki</Link>
      <h1 className="mt-2 mb-2 text-4xl">Cohérence des documents</h1>
      <p className="mb-6 text-brun/80">L'IA compare montants, dates et noms entre les documents et signale ce qui ne colle pas.</p>
      {!autorise && <p>Réservé au bureau et aux anciens.</p>}
      {erreur && <p role="alert" className="text-terracotta">{erreur}</p>}
      {autorise && !erreur && trouvees.length === 0 && (
        <Card className="max-w-xl"><p className="font-semibold">Aucune contradiction détectée entre les documents.</p></Card>
      )}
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
    </AppLayout>
  );
}
