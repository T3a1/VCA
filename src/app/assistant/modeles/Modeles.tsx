"use client";

import { useState, useTransition } from "react";
import { Button, Card } from "@/components/ui";
import { genererCourrier } from "./actions";
import { MODELES, type TypeModele } from "./types";

export function Modeles() {
  const [type, setType] = useState<TypeModele>("mairie");
  const [details, setDetails] = useState("");
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState("");
  const [copie, setCopie] = useState(false);
  const [attente, demarrer] = useTransition();

  function generer(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    setCopie(false);
    demarrer(async () => {
      const res = await genererCourrier(type, details);
      if (res.error) setErreur(res.error);
      else setTexte(res.texte ?? "");
    });
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <form onSubmit={generer} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Type de courrier
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TypeModele)}
            className="rounded-bouton border border-brun bg-papier px-3 py-2 font-normal"
          >
            {Object.entries(MODELES).map(([cle, m]) => (
              <option key={cle} value={cle}>{m.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Précisions (date, lieu, nombre de personnes, objet…)
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Gala de mars 2027, 260 personnes, salle de l'Orangerie"
            className="rounded-bouton border border-brun bg-papier px-3 py-2 font-normal"
          />
        </label>
        <div><Button disabled={attente}>{attente ? "Rédaction en cours…" : "Rédiger le courrier"}</Button></div>
      </form>
      {erreur && <p role="alert" className="text-terracotta">{erreur}</p>}
      {texte && (
        <Card ombre>
          <p className="whitespace-pre-wrap">{texte}</p>
          <Button
            type="button"
            variant="secondaire"
            className="mt-4"
            onClick={() => navigator.clipboard.writeText(texte).then(() => setCopie(true)).catch(() => setErreur("Copie impossible, sélectionne le texte."))}
          >
            {copie ? "Copié" : "Copier le courrier"}
          </Button>
        </Card>
      )}
    </div>
  );
}
