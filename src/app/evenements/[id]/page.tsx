import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { formaterPeriode } from "../dates";
import { lireEvenement } from "../donnees";

export default async function PageEvenement({ params }: { params: Promise<{ id: string }> }) {
  await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement) notFound();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/evenements" className="font-semibold text-terracotta">
        ← Tous les événements
      </Link>
      <header className="flex flex-col items-start gap-2">
        {evenement.assos && <Badge ton="moutarde">{evenement.assos.nom}</Badge>}
        <h1 className="text-4xl">{evenement.titre}</h1>
      </header>
      <Card ombre className="flex flex-col gap-3">
        <p>
          <strong>Quand :</strong> {formaterPeriode(evenement.debut, evenement.fin)}
        </p>
        {evenement.lieu && (
          <p>
            <strong>Où :</strong> {evenement.lieu}
          </p>
        )}
        {evenement.description && <p className="whitespace-pre-line">{evenement.description}</p>}
      </Card>
    </div>
  );
}
