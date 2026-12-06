"use client";

import { useState, useTransition } from "react";
import { Alerte, Button, Card, ZoneTexte } from "@/components/ui";
import { brouillonDepuisTexte } from "./actions";
import { Formulaire } from "./Formulaire";

export function Creation({ assos, initial }: { assos: { id: string; nom: string }[]; initial: Record<string, string> }) {
  const [texte, setTexte] = useState("");
  const [valeurs, setValeurs] = useState(initial);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [rempli, setRempli] = useState(false);
  const [enCours, demarrer] = useTransition();

  function analyser() {
    setErreur(null);
    setRempli(false);
    demarrer(async () => {
      const r = await brouillonDepuisTexte(texte);
      if (r.erreur || !r.valeurs) return setErreur(r.erreur ?? "L'analyse a échoué.");
      setValeurs({ ...initial, ...r.valeurs });
      setVersion((v) => v + 1);
      setRempli(true);
    });
  }

  return (
    <>
      <Card ombre>
        <div className="flex flex-col gap-3">
          <ZoneTexte
            id="texte-evenement"
            label="Décris ton événement"
            rows={3}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            placeholder="Tournoi de futsal le 22 janvier à 18h au gymnase, 40 personnes"
          />
          <div>
            <Button type="button" variant="secondaire" onClick={analyser} disabled={enCours || texte.trim().length < 5}>
              {enCours ? "Analyse…" : "Pré-remplir le formulaire"}
            </Button>
          </div>
          {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
          {rempli && <p role="status">Formulaire pré-rempli : relis, corrige puis valide. Rien n'est enregistré.</p>}
        </div>
      </Card>
      <Formulaire key={version} assos={assos} initial={valeurs} />
    </>
  );
}
