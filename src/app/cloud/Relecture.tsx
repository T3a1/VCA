"use client";

import { useState } from "react";
import { Badge, Button, Input } from "@/components/ui";
import { masquer, rapportMasques } from "@/lib/cloud/masking";
import { TexteMasque } from "./TexteMasque";

const LIMITE = 20_000;

/** Relecture avant enregistrement : on voit ce qui sera mémorisé et on peut masquer davantage. */
export function Relecture({
  texte,
  masques,
  valider,
  annuler,
}: {
  texte: string;
  masques: number;
  valider: (termes: string[]) => void;
  annuler: () => void;
}) {
  const [termes, setTermes] = useState<string[]>([]);
  const [saisie, setSaisie] = useState("");
  const apercu = masquer(texte, termes);
  const total = masques + (apercu.rapport.manuel ?? 0);

  function ajouter() {
    const terme = saisie.trim();
    if (terme.length >= 2 && !termes.includes(terme)) setTermes([...termes, terme]);
    setSaisie("");
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-2 rounded-bouton border border-trait bg-papier p-3">
      <p className="font-semibold">{total > 0 ? `${total} élément(s) masqué(s)` : "Aucun élément sensible détecté"}</p>
      <div className="flex flex-wrap gap-2">
        {rapportMasques(apercu.texte).map(({ libelle, nombre }) => (
          <Badge key={libelle}>
            {libelle} : {nombre}
          </Badge>
        ))}
      </div>
      <TexteMasque texte={apercu.texte.slice(0, LIMITE)} tronque={apercu.texte.length > LIMITE} />
      <div className="flex flex-wrap gap-2">
        <Input
          aria-label="Mot ou passage à masquer"
          placeholder="Masquer aussi (nom, adresse…)"
          className="min-w-0 flex-1"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ajouter()}
        />
        <Button type="button" variant="secondaire" onClick={ajouter} disabled={saisie.trim().length < 2}>
          Masquer
        </Button>
      </div>
      {termes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {termes.map((terme) => (
            <Button
              key={terme}
              type="button"
              variant="secondaire"
              aria-label={`Retirer le terme ${terme}`}
              className="px-3 py-1"
              onClick={() => setTermes(termes.filter((t) => t !== terme))}
            >
              {terme} ✕
            </Button>
          ))}
        </div>
      )}
      <p>Le masquage protège la mémoire et l’assistant. Le fichier original reste téléchargeable tel quel.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => valider(termes)}>
          Enregistrer
        </Button>
        <Button type="button" variant="secondaire" onClick={annuler}>
          Abandonner
        </Button>
      </div>
    </div>
  );
}
