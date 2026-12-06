"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Alerte, Button, Card, Input, ZoneTexte } from "@/components/ui";
import type { SourceRapport } from "@/lib/ai/rapport";
import { genererRapportMoral, type EtatRapport } from "./actions";

const dateFr = (jour: string) => new Date(jour).toLocaleDateString("fr-FR", { timeZone: "UTC" });

function Brouillon({ initial, sources, asso, du, au }: { initial: string; sources: SourceRapport[]; asso: string; du: string; au: string }) {
  const [texte, setTexte] = useState(initial);
  // Seules les sources encore citées dans le texte relu restent listées.
  const citees = sources.filter((s) => texte.includes(`[${s.ref}]`));

  return (
    <div className="flex flex-col gap-4">
      <Alerte ton="info" className="print:hidden">
        Brouillon écrit par l&apos;IA à partir de tes données : relis chaque chiffre, corrige et complète les passages « À compléter » avant l&apos;AG. Rien n&apos;est enregistré.
      </Alerte>
      <ZoneTexte
        aria-label="Rapport moral, brouillon modifiable"
        value={texte}
        onChange={(ev) => setTexte(ev.target.value)}
        rows={22}
        className="print:hidden"
      />
      {/* Sur papier : le texte relu en pleine page, sans cadre de saisie. */}
      <div className="hidden print:block">
        <p className="font-semibold">
          {asso} — du {dateFr(du)} au {dateFr(au)}
        </p>
        <div className="whitespace-pre-wrap">{texte}</div>
      </div>
      <section aria-labelledby="sources">
        <h2 id="sources" className="mb-2 text-2xl">
          Sources citées
        </h2>
        {citees.length === 0 ? (
          <p>Aucune source citée dans le texte actuel.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {citees.map((s) => (
              <li key={s.ref}>
                <strong>[{s.ref}]</strong>{" "}
                {s.href ? (
                  <Link href={s.href} className="font-semibold text-terracotta underline">
                    {s.libelle}
                  </Link>
                ) : (
                  s.libelle
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="flex flex-wrap gap-3 print:hidden">
        <Button type="button" onClick={() => window.print()}>
          Imprimer / enregistrer en PDF
        </Button>
      </div>
    </div>
  );
}

export function Rapport({ asso, du, au }: { asso: string; du: string; au: string }) {
  const [etat, generer, enCours] = useActionState<EtatRapport, FormData>(
    (precedent, form) => genererRapportMoral(precedent, form).catch(() => ({ erreur: "Connexion impossible, réessaie." })),
    {},
  );

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Card className="print:hidden">
        <form action={generer} className="grid gap-3 sm:grid-cols-2">
          <Input id="du" label="Début de la période" name="du" type="date" defaultValue={du} required />
          <Input id="au" label="Fin de la période" name="au" type="date" defaultValue={au} required />
          <div className="sm:col-span-2">
            <Button type="submit" disabled={enCours}>
              {enCours ? "Rédaction en cours…" : etat.texte ? "Régénérer le brouillon" : "Générer le brouillon"}
            </Button>
          </div>
        </form>
      </Card>
      {etat.erreur && <Alerte ton="erreur">{etat.erreur}</Alerte>}
      {etat.texte && etat.sources && etat.du && etat.au && (
        <Brouillon key={etat.texte} initial={etat.texte} sources={etat.sources} asso={asso} du={etat.du} au={etat.au} />
      )}
    </div>
  );
}
