"use client";

import { useEffect, useState } from "react";
import { Button, Mascotte, Modal } from "@/components/ui";

const CLE = "passation-visite-vue";

const ETAPES = [
  { titre: "Bienvenue sur Passation", texte: "La mémoire de votre asso, transmise d'un bureau à l'autre. Un tour rapide en 4 étapes." },
  { titre: "Le cloud et le wiki", texte: "Déposez vos documents dans le cloud, puis retrouvez les procédures dans le wiki de l'espace." },
  { titre: "L'assistant", texte: "Posez vos questions en langage naturel : il répond à partir des documents de votre asso." },
  { titre: "La passation", texte: "Au changement de bureau, préparez les fiches de poste et suivez la transmission, tâche par tâche." },
];

export function VisiteGuidee() {
  const [etape, setEtape] = useState<number | null>(null);

  useEffect(() => {
    try {
      if (!localStorage.getItem(CLE)) setEtape(0);
    } catch {
      /* stockage indisponible : pas de visite */
    }
  }, []);

  const fermer = () => {
    try {
      localStorage.setItem(CLE, "1");
    } catch {
      /* ignoré */
    }
    setEtape(null);
  };

  if (etape === null) return null;
  const e = ETAPES[etape];
  const derniere = etape === ETAPES.length - 1;
  return (
    <Modal ouvert onFermer={fermer} titre={e.titre}>
      <Mascotte className="mx-auto mb-3 w-24" />
      <p>{e.texte}</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-sm">
          {etape + 1} / {ETAPES.length}
        </span>
        <div className="flex gap-2">
          <Button variant="secondaire" onClick={fermer}>
            Passer
          </Button>
          <Button onClick={() => (derniere ? fermer() : setEtape(etape + 1))}>
            {derniere ? "Terminer" : "Suivant"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
