"use client";

import { useState } from "react";
import { Button, Card, Input, Select, ZoneTexte } from "@/components/ui";
import { Envoyer } from "@/components/ui/Envoyer";
import { CATEGORIES_WIKI, MODELES_FICHES } from "@/lib/wiki/modeles";
import { creerFiche } from "../actions";

export function FormulaireFiche() {
  const [cle, setCle] = useState("");
  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [categorie, setCategorie] = useState("procedure");
  const [rempli, setRempli] = useState<string | null>(null);

  function appliquer(nouvelleCle: string) {
    setCle(nouvelleCle);
    const m = MODELES_FICHES.find((x) => x.cle === nouvelleCle);
    if (!m) return setRempli(null);
    setTitre(m.titre);
    setContenu(m.contenu);
    setCategorie(m.categorie);
    setRempli(m.nom);
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Card ombre>
        <div className="flex flex-col gap-2">
          <Select id="modele" label="Partir d'un modèle" value={cle} onChange={(e) => appliquer(e.target.value)}>
            <option value="">Page vide</option>
            {MODELES_FICHES.map((m) => (
              <option key={m.cle} value={m.cle}>{m.nom}</option>
            ))}
          </Select>
          {rempli && (
            <p role="status">
              Modèle « {rempli} » chargé : remplace les passages entre crochets, puis enregistre. Rien n&apos;est enregistré pour l&apos;instant.
            </p>
          )}
        </div>
      </Card>
      <form action={creerFiche} className="flex flex-col gap-4">
        <Input id="titre" name="titre" label="Titre" value={titre} onChange={(e) => setTitre(e.target.value)} required />
        <Select id="categorie" name="categorie" label="Catégorie" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          {CATEGORIES_WIKI.map((c) => (
            <option key={c.cle} value={c.cle}>{c.label}</option>
          ))}
        </Select>
        <ZoneTexte id="contenu" name="contenu" label="Contenu (markdown)" value={contenu} onChange={(e) => setContenu(e.target.value)} rows={18} className="font-normal" />
        <div className="flex gap-2">
          <Envoyer enCours="Enregistrement…">Enregistrer la fiche</Envoyer>
          <Button type="button" variant="secondaire" onClick={() => { setCle(""); setTitre(""); setContenu(""); setRempli(null); }}>
            Vider
          </Button>
        </div>
      </form>
    </div>
  );
}
