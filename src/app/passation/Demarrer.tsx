"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { demarrerPassation } from "./actions";
import { POSTES } from "./postes";

export function Demarrer() {
  const [erreur, setErreur] = useState("");
  const [attente, demarrer] = useTransition();
  return (
    <div>
      <p className="mb-2 font-semibold">Démarrer une passation pour le poste :</p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(POSTES).map(([cle, p]) => (
          <Button key={cle} variant="doux" disabled={attente} onClick={() => demarrer(async () => setErreur((await demarrerPassation(cle)).error ?? ""))}>
            {p.label}
          </Button>
        ))}
      </div>
      {erreur && <p role="alert" className="mt-2 text-terracotta">{erreur}</p>}
    </div>
  );
}
