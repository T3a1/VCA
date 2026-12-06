"use client";

import { useActionState, useState } from "react";
import { Alerte, Button, Card, ZoneTexte } from "@/components/ui";
import { genererCampagne, type Campagne as EtatCampagne } from "../posts";

function PostJalon({ jalon, publication, initial }: { jalon: number; publication: string; initial: string }) {
  const [texte, setTexte] = useState(initial);
  const [copie, setCopie] = useState(false);
  const [echec, setEchec] = useState(false);
  const date = new Date(publication).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" });

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      setEchec(true); // presse-papiers refusé : le texte reste sélectionnable à la main
    }
  }

  return (
    <Card className="flex flex-col gap-3">
      <h3 className="text-xl">
        J-{jalon} <span className="text-base font-normal">· à publier le {date}</span>
      </h3>
      <ZoneTexte aria-label={`Post J-${jalon}`} value={texte} onChange={(ev) => setTexte(ev.target.value)} rows={5} />
      {echec && <Alerte ton="erreur">Copie impossible : sélectionne le texte à la main.</Alerte>}
      <Button type="button" variant="secondaire" className="self-start" onClick={copier}>
        {copie ? "Copié !" : "Copier"}
      </Button>
    </Card>
  );
}

/** Trois posts planifiés avant l'événement, générés à la demande et non enregistrés. */
export function Campagne({ evenementId }: { evenementId: string }) {
  const [etat, generer, enCours] = useActionState<EtatCampagne>(
    () => genererCampagne(evenementId).catch(() => ({ erreur: "Connexion impossible, réessaie." })),
    {},
  );

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl text-terracotta">Campagne J-14 · J-7 · J-1</h2>
      <p className="text-sm">Un post par étape, à publier toi-même aux dates indiquées. Rien n&apos;est enregistré.</p>
      <form action={generer}>
        <Button type="submit" variant="doux" disabled={enCours}>
          {enCours ? "Rédaction en cours…" : etat.posts ? "Régénérer la campagne" : "Générer la campagne"}
        </Button>
      </form>
      {etat.erreur && <Alerte ton="erreur">{etat.erreur}</Alerte>}
      {etat.posts?.map((p) => (
        <PostJalon key={p.jalon + p.texte} jalon={p.jalon} publication={p.publication} initial={p.texte} />
      ))}
    </section>
  );
}
