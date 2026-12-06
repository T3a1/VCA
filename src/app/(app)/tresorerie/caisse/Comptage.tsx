"use client";

import { useState } from "react";
import { Envoyer, Input } from "@/components/ui";
import { libelleValeur, VALEURS } from "@/lib/caisse";
import { compter } from "./actions";

const euros = (c: number) => (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

/** Saisie billet par billet, pièce par pièce ; le total se met à jour pendant la frappe. */
export function Comptage({ depart }: { depart: Record<string, number> }) {
  const [q, setQ] = useState<Record<number, string>>(() => Object.fromEntries(VALEURS.map((v) => [v, depart[String(v)] ? String(depart[String(v)]) : ""])));
  const total = VALEURS.reduce((s, v) => s + v * (Number.isInteger(Number(q[v])) && Number(q[v]) > 0 ? Math.min(Number(q[v]), 9999) : 0), 0);

  return (
    <form action={compter} className="flex flex-col gap-4">
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {VALEURS.map((v) => (
          <label key={v} className="grid grid-cols-[1fr_5rem_6rem] items-center gap-2 text-sm">
            <span className="font-semibold">{libelleValeur(v)}</span>
            <input
              name={`v${v}`}
              type="number"
              min={0}
              max={9999}
              inputMode="numeric"
              aria-label={`Nombre : ${libelleValeur(v)}`}
              value={q[v]}
              onChange={(e) => setQ((x) => ({ ...x, [v]: e.target.value }))}
              className="rounded-bouton border border-trait bg-papier px-2 py-1 text-right"
            />
            <span className="text-right">{euros(v * (Number(q[v]) > 0 ? Number(q[v]) : 0))}</span>
          </label>
        ))}
      </div>
      <p className="text-xl" aria-live="polite">Total compté : <strong>{euros(total)}</strong></p>
      <Input id="motif" name="motif" label="Motif (soirée, fin de mois, passation…)" maxLength={200} />
      <Input id="note" name="note" label="Note (facultatif)" maxLength={1000} />
      <div><Envoyer enCours="Enregistrement…">Enregistrer le comptage</Envoyer></div>
    </form>
  );
}
