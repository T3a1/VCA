"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Badge, Button, Card, Case, Input } from "@/components/ui";
import { cocher, genererFiche, repondreEntretien } from "./actions";
import { POSTES, type ItemChecklist, type Message } from "./postes";

export type PassationData = {
  id: string;
  poste: string;
  statut: "en_cours" | "terminee";
  checklist: ItemChecklist[];
  entretien: Message[];
  fiche_poste: string | null;
  infos_a_transmettre: string | null;
};

export function Passation({ p }: { p: PassationData }) {
  const [messages, setMessages] = useState<Message[]>(p.entretien);
  const [reponse, setReponse] = useState("");
  const [erreur, setErreur] = useState("");
  const [attente, demarrer] = useTransition();
  const faits = p.checklist.filter((i) => i.fait).length;
  const close = p.statut === "terminee";

  function envoyer(texte?: string) {
    setErreur("");
    demarrer(async () => {
      const res = await repondreEntretien(p.id, texte);
      if (res.error) setErreur(res.error);
      else if (res.messages) {
        setMessages(res.messages);
        setReponse("");
      }
    });
  }

  return (
    <Card ombre className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl">{POSTES[p.poste]?.label ?? p.poste}</h2>
        <div className="flex gap-2">
          {close && <Badge ton="sauge">Terminée</Badge>}
          <Badge>{faits}/{p.checklist.length}</Badge>
        </div>
      </div>
      <ul className="flex flex-col gap-1">
        {p.checklist.map((item, i) => (
          <li key={i}>
            <Case checked={item.fait} disabled={close || attente} onChange={(e) => { const fait = e.target.checked; demarrer(async () => setErreur((await cocher(p.id, i, fait)).error ?? "")); }}>
              <span className={item.fait ? "line-through opacity-80" : ""}>{item.label}</span>
            </Case>
          </li>
        ))}
      </ul>
      <div className="border-t border-trait/20 pt-4">
        <h3 className="mb-2 text-xl">Entretien avec le sortant</h3>
        {messages.map((m, i) => (
          <p key={i} className={`mb-2 rounded-carte px-3 py-2 ${m.role === "user" ? "self-end bg-moutarde font-semibold" : "bg-sable"}`}>{m.content}</p>
        ))}
        {close ? (
          messages.length === 0 && <p className="text-brun/70">Aucun entretien enregistré.</p>
        ) : messages.length === 0 ? (
          <Button disabled={attente} onClick={() => envoyer()}>Commencer l'entretien</Button>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (reponse.trim() && !attente) envoyer(reponse); }} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1"><Input id={`rep-${p.id}`} label="Ta réponse" value={reponse} onChange={(e) => setReponse(e.target.value)} maxLength={2000} /></div>
            <Button disabled={attente || !reponse.trim()}>Répondre</Button>
          </form>
        )}
        {attente && <p role="status" className="mt-2 text-brun/70">En cours…</p>}
        {erreur && <p role="alert" className="mt-2 text-terracotta">{erreur}</p>}
      </div>
      {!close && messages.filter((m) => m.role === "user").length >= 2 && (
        <Button variant="secondaire" disabled={attente} onClick={() => demarrer(async () => setErreur((await genererFiche(p.id)).error ?? ""))}>
          {p.fiche_poste ? "Régénérer la fiche de poste" : "Générer la fiche de poste"}
        </Button>
      )}
      {p.fiche_poste && (
        <div className="border-t border-trait/20 pt-4">
          <h3 className="mb-2 text-xl">Fiche de poste</h3>
          <p className="whitespace-pre-wrap">{p.fiche_poste}</p>
          {p.infos_a_transmettre && (<><h3 className="mb-2 mt-4 text-xl">À transmettre</h3><p className="whitespace-pre-wrap">{p.infos_a_transmettre}</p></>)}
          <Link href={`/passation/quiz?poste=${p.poste}`} className="mt-4 inline-flex min-h-10 items-center rounded-bouton border border-trait bg-papier px-4 py-2 font-semibold hover:bg-sable">Passer le quiz de ce poste</Link>
        </div>
      )}
    </Card>
  );
}
