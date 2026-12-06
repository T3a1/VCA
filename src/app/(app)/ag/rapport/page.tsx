import Link from "next/link";
import { Card, Onglets, Titre } from "@/components/ui";
import { ONGLETS_REUNIONS } from "../../reunions/onglets";
import { aujourdhui, contexte } from "../commun";
import { Rapport } from "./Rapport";

export default async function PageRapportMoral() {
  const { asso, ecrit } = await contexte();
  const fin = aujourdhui();
  const d = new Date(`${fin}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  d.setUTCDate(d.getUTCDate() + 1);
  const debut = d.toISOString().slice(0, 10);

  return (
    <>
      <div className="print:hidden">
        <Titre icone="personnes" sousTitre="Un brouillon à relire et à corriger, sourcé sur tes événements, ta trésorerie et tes décisions.">
          Rapport moral
        </Titre>
        <Onglets onglets={ONGLETS_REUNIONS} actif="/ag" label="Réunions" />
        <p className="mb-4">
          <Link href="/ag" className="font-semibold text-terracotta underline">
            ← Retour aux assemblées générales
          </Link>
        </p>
      </div>
      {ecrit ? <Rapport asso={asso.nom} du={debut} au={fin} /> : <Card>Le rapport moral est réservé au bureau de l&apos;association.</Card>}
    </>
  );
}
