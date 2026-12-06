"use client";

import { useActionState } from "react";
import { Alerte, Button } from "@/components/ui";
import { genererLecons, type EtatLecons } from "./lecons-actions";

export function LeconsSynthese({ evenementId }: { evenementId: string }) {
  const [etat, generer, enCours] = useActionState<EtatLecons>(
    () => genererLecons(evenementId).catch(() => ({ erreur: "Connexion impossible, réessaie." })),
    {},
  );

  return (
    <div className="flex flex-col gap-3">
      <form action={generer}>
        <Button type="submit" variant="doux" disabled={enCours}>
          {enCours ? "Synthèse en cours…" : etat.texte ? "Régénérer la synthèse" : "Synthétiser avec l'IA"}
        </Button>
      </form>
      {etat.erreur && <Alerte ton="erreur">{etat.erreur}</Alerte>}
      {etat.texte && <p className="whitespace-pre-line">{etat.texte}</p>}
    </div>
  );
}
