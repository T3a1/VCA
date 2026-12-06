"use client";

import { useState, useTransition } from "react";
import { Alerte, Button, Card, Input, Select, ZoneTexte } from "@/components/ui";
import { MODELES, modeleParId, type Valeurs } from "@/lib/modeles/catalogue";
import { ameliorerRedaction } from "./actions";

export function Modeles({ asso, president }: { asso: string; president: string }) {
  const [id, setId] = useState(MODELES[0].id);
  const [valeurs, setValeurs] = useState<Valeurs>({ asso, president });
  const [amelioré, setAmelioré] = useState<{ pour: string; texte: string } | null>(null);
  const [erreur, setErreur] = useState("");
  const [copie, setCopie] = useState(false);
  const [enCours, demarrer] = useTransition();

  const modele = modeleParId(id) ?? MODELES[0];
  const base = modele.generer(valeurs);
  // Le texte amélioré n'est valable que pour le texte de base dont il vient.
  const texte = amelioré && amelioré.pour === base ? amelioré.texte : base;

  const changer = (champ: string, v: string) => setValeurs((o) => ({ ...o, [champ]: v }));

  const ameliorer = () => {
    setErreur("");
    demarrer(async () => {
      try {
        const r = await ameliorerRedaction(base);
        if (r.erreur) setErreur(r.erreur);
        else if (r.texte) setAmelioré({ pour: base, texte: r.texte });
      } catch {
        setErreur("Connexion impossible, réessaie.");
      }
    });
  };

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      setErreur("Copie impossible : sélectionne le texte et copie-le à la main.");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="flex flex-col gap-3 print:hidden">
        <Select id="modele" label="Document" value={id} onChange={(e) => setId(e.target.value)}>
          {MODELES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.titre}
            </option>
          ))}
        </Select>
        <p className="text-sm">{modele.description}</p>
        {modele.champs.map((c) =>
          c.type === "textarea" ? (
            <ZoneTexte key={`${id}-${c.id}`} id={`${id}-${c.id}`} label={c.label} rows={4} placeholder={c.placeholder} value={valeurs[c.id] ?? ""} onChange={(e) => changer(c.id, e.target.value)} />
          ) : (
            <Input
              key={`${id}-${c.id}`}
              id={`${id}-${c.id}`}
              label={c.label}
              type={c.type ?? "text"}
              placeholder={c.placeholder}
              value={valeurs[c.id] ?? ""}
              onChange={(e) => changer(c.id, e.target.value)}
            />
          ),
        )}
      </Card>
      <div className="flex flex-col gap-3">
        <Alerte ton="info" className="print:hidden">
          Les passages entre crochets restent à compléter. Relis avant d&apos;envoyer ou de signer.
        </Alerte>
        {erreur && <Alerte ton="erreur" className="print:hidden">{erreur}</Alerte>}
        <article className="rounded-carte border border-trait bg-papier p-5 print:border-0 print:p-0" aria-label="Aperçu du document">
          <h2 className="mb-3 text-2xl">{modele.titre}</h2>
          <div className="whitespace-pre-wrap">{texte}</div>
        </article>
        <div className="flex flex-wrap gap-3 print:hidden">
          <Button type="button" onClick={copier}>
            {copie ? "Copié" : "Copier"}
          </Button>
          <Button type="button" onClick={() => window.print()}>
            Imprimer / PDF
          </Button>
          <Button type="button" onClick={ameliorer} disabled={enCours}>
            {enCours ? "Rédaction en cours…" : "Améliorer la rédaction"}
          </Button>
          {texte !== base && (
            <Button type="button" onClick={() => setAmelioré(null)}>
              Revenir au texte d&apos;origine
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
