"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Alerte, Button, Card, Fichier } from "@/components/ui";
import type { TypeImport } from "@/lib/csv-import";
import { confirmer, previsualiser, type Apercu, type Resultat } from "./actions";

export function Importeur({ type, retour }: { type: TypeImport; retour: string }) {
  const [fichier, setFichier] = useState<File | null>(null);
  const [apercu, setApercu] = useState<Apercu | null>(null);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [enCours, demarrer] = useTransition();

  const donnees = () => {
    const f = new FormData();
    if (fichier) f.set("csv", fichier);
    return f;
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <Fichier
            id="csv"
            label="Fichier CSV"
            accept=".csv,text/csv"
            onChange={(e) => {
              setFichier(e.target.files?.[0] ?? null);
              setApercu(null);
              setResultat(null);
            }}
          />
        </div>
        <Button
          type="button"
          disabled={!fichier || enCours}
          onClick={() =>
            demarrer(async () => {
              setResultat(null);
              setApercu(await previsualiser(type, donnees()));
            })
          }
        >
          {enCours && !apercu ? "Analyse…" : "Prévisualiser"}
        </Button>
      </Card>

      {apercu?.erreur && <Alerte ton="erreur">{apercu.erreur}</Alerte>}
      {resultat && <Alerte ton={resultat.ok ? "succes" : "erreur"}>{resultat.message}</Alerte>}

      {apercu && !apercu.erreur && !resultat?.ok && (
        <>
          <p>
            {apercu.valides} ligne(s) valide(s), {apercu.lignes.length - apercu.valides} invalide(s) (ignorées à l’import).
          </p>
          <div className="overflow-x-auto rounded-bouton border border-trait">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Aperçu des lignes du fichier</caption>
              <thead className="bg-papier">
                <tr>
                  <th scope="col" className="px-3 py-2">Ligne</th>
                  <th scope="col" className="px-3 py-2">Contenu</th>
                  <th scope="col" className="px-3 py-2">État</th>
                </tr>
              </thead>
              <tbody>
                {apercu.lignes.map((l) => (
                  <tr key={l.numero} className="border-t border-trait">
                    <td className="px-3 py-2">{l.numero}</td>
                    <td className="break-all px-3 py-2">{l.cellules.join(" · ")}</td>
                    <td className={`px-3 py-2 font-semibold ${l.erreur ? "text-terracotta" : ""}`}>{l.erreur ?? "Valide"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            type="button"
            disabled={!apercu.valides || enCours}
            onClick={() =>
              demarrer(async () => {
                const r = await confirmer(type, donnees());
                setResultat(r);
                if (r.ok) setApercu(null);
              })
            }
          >
            {enCours ? "Import…" : `Importer ${apercu.valides} ligne(s) valide(s)`}
          </Button>
        </>
      )}
      <Link href={retour} className="self-start font-semibold underline">
        Retour
      </Link>
    </div>
  );
}
