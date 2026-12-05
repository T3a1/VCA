"use client";

import { useState, useTransition } from "react";
import { Button, Card, Input } from "@/components/ui";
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
            <label key={cle} className="flex flex-col gap-1 text-sm font-semibold">
              {libelle}
              <textarea
                rows={4}
                maxLength={4000}
                value={saisie[cle]}
                onChange={(ev) => changer(ev.target.value)}
                className="w-full rounded-bouton border border-brun bg-papier px-3 py-2 font-normal"
              />
            </label>
          ) : (
            <Input key={cle} id={cle} label={libelle} inputMode="decimal" value={saisie[cle]} onChange={(ev) => changer(ev.target.value)} />
          );
        })}
        {erreur && <p role="alert" className="font-semibold text-terracotta">{erreur}</p>}
        <Button type="submit" disabled={enCours} className="self-start">
          {enCours ? "Ajout à la mémoire…" : "Ajouter à la mémoire"}
        </Button>
      </form>
    </Card>
  );
}
