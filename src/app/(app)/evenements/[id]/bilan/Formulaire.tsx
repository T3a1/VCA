"use client";

import { useState, useTransition } from "react";
import { Alerte, Button, Card, Input, ZoneTexte } from "@/components/ui";
import { enregistrerBilan } from "./actions";
import { CHAMPS, type Saisie } from "./document";

const VIDE = Object.fromEntries(CHAMPS.map(([cle]) => [cle, ""])) as Saisie;
const LONGS = ["reussites", "difficultes", "lecons"];

export function Formulaire({ evenementId }: { evenementId: string }) {
  const [saisie, setSaisie] = useState(VIDE);
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();

  return (
    <Card ombre>
      <form
        className="flex flex-col gap-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          demarrer(async () => setErreur((await enregistrerBilan(evenementId, saisie))?.erreur ?? ""));
        }}
      >
        {CHAMPS.map(([cle, libelle]) => {
          const changer = (valeur: string) => setSaisie((s) => ({ ...s, [cle]: valeur }));
          return LONGS.includes(cle) ? (
            <ZoneTexte
              key={cle}
              id={cle}
              label={libelle}
              rows={4}
              maxLength={4000}
              value={saisie[cle]}
              onChange={(ev) => changer(ev.target.value)}
            />
          ) : (
            <Input key={cle} id={cle} label={libelle} inputMode="decimal" value={saisie[cle]} onChange={(ev) => changer(ev.target.value)} />
          );
        })}
        {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
        <Button type="submit" disabled={enCours} className="self-start">
          {enCours ? "Ajout à la mémoire…" : "Ajouter à la mémoire"}
        </Button>
      </form>
    </Card>
  );
}
