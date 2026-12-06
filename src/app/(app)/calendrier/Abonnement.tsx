"use client";

import { useState, useSyncExternalStore } from "react";
import { Alerte, Button, Card } from "@/components/ui";
import { urlAbonnement } from "@/lib/ics";

const sansAbonnement = () => () => {};

/** Abonnement au calendrier public de l'espace : lien webcal:// (ouvre l'appli agenda) et URL https à copier. */
export function Abonnement({ espaceSlug }: { espaceSlug: string }) {
  const origine = useSyncExternalStore(sansAbonnement, () => window.location.origin, () => "");
  const [copie, setCopie] = useState(false);
  const [echec, setEchec] = useState(false);
  const https = urlAbonnement(espaceSlug, origine);
  const webcal = https.replace(/^https?:/, "webcal:");

  async function copier() {
    try {
      await navigator.clipboard.writeText(https);
      setCopie(true);
      setEchec(false);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      setEchec(true); // presse-papiers refusé : l'URL reste affichée
    }
  }

  return (
    <Card className="flex flex-col gap-2">
      <h2 className="text-2xl">S&apos;abonner au calendrier</h2>
      <p className="text-sm">
        Les événements publics de l&apos;espace dans ton agenda (Google, Apple, Outlook), mis à jour automatiquement.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {origine ? (
          <a
            href={webcal}
            className="rounded-bouton border border-trait bg-moutarde px-3 py-1 font-semibold hover:bg-sable"
          >
            S&apos;abonner
          </a>
        ) : null}
        <Button type="button" variant="secondaire" onClick={copier} disabled={!origine}>
          {copie ? "URL copiée !" : "Copier l'URL"}
        </Button>
      </div>
      {origine && <code className="text-xs break-all">{https}</code>}
      {echec && <Alerte ton="erreur">Copie impossible : sélectionne l&apos;URL à la main.</Alerte>}
    </Card>
  );
}
