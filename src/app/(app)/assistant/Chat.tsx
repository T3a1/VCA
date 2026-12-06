"use client";

import { sansMarkdown } from "@/lib/texte";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Badge, Button, Card, Input } from "@/components/ui";
import type { MemorySource } from "@/lib/ai";
import { correspond, developper, mentionEnCours, type ActionMention, type EvenementMention } from "@/lib/assistant/mentions";
import { Dictee } from "./Dictee";
import { sauvegarderConversation, type EchangeSauve } from "./historique";
import { Retour } from "./Retour";

const SUGGESTIONS_PAR_DEFAUT = [
  "Quel budget a été validé pour le gala ?",
  "Qui est le traiteur et à quel tarif ?",
  "Comment faire une demande de remboursement ?",
  "Quels sont les contacts clés à connaître ?",
];

type Echange = { question: string; reponse?: { answer: string; sources: MemorySource[] }; erreur?: string };

export function Chat({
  questionInitiale = "",
  conversation,
  historique = false,
  suggestions = SUGGESTIONS_PAR_DEFAUT,
  evenements = [],
  actions = [],
}: {
  questionInitiale?: string;
  conversation?: { id: string; echanges: EchangeSauve[] };
  /** Vrai si la base gère l'historique : sinon la conversation n'est pas enregistrée (comme avant). */
  historique?: boolean;
  suggestions?: string[];
  /** Événements à venir (cible des #) et actions (cible des @) proposés dans la zone de question. */
  evenements?: EvenementMention[];
  actions?: ActionMention[];
}) {
  const router = useRouter();
  const [ouverte, setOuverte] = useState<MemorySource | null>(null);
  const [echanges, setEchanges] = useState<Echange[]>(conversation?.echanges ?? []);
  const [question, setQuestion] = useState(questionInitiale);
  const [attente, setAttente] = useState(false);
  const arret = useRef<AbortController | null>(null);
  const convId = useRef<string | null>(conversation?.id ?? null);
  const sauvable = useRef(historique);
  const sauves = useRef(conversation?.echanges.length ?? 0);

  // Enregistre la conversation dès qu'une réponse est terminée, au mieux : un échec ne gêne jamais la discussion.
  useEffect(() => {
    const termines = echanges.filter((x) => x.reponse?.answer).length;
    if (!sauvable.current || attente || termines === 0 || termines === sauves.current) return;
    sauves.current = termines;
    void sauvegarderConversation(convId.current, echanges)
      .then((r) => {
        convId.current = r.id ?? convId.current;
        if (!r.disponible) sauvable.current = false;
      })
      .catch(() => {});
  }, [echanges, attente]);

  const maj = (fn: (e: Echange) => Echange) =>
    setEchanges((prev) => prev.map((x, i) => (i === prev.length - 1 ? fn(x) : x)));

  async function envoyer(e: React.FormEvent | null, texte?: string) {
    e?.preventDefault();
    const q = (texte ?? question).trim();
    if (!q || attente) return;
    const historique = echanges.flatMap((x) => (x.reponse ? [{ question: x.question, answer: x.reponse.answer }] : []));
    setQuestion("");
    setEchanges((prev) => [...prev, { question: q, reponse: { answer: "", sources: [] } }]);
    setAttente(true);
    const controleur = new AbortController();
    arret.current = controleur;
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: developper(q, evenements), historique }),
        signal: controleur.signal,
      });
      if (!res.ok || !res.body) throw new Error("indisponible");
      const lecteur = res.body.getReader();
      const decodeur = new TextDecoder();
      let reste = "";
      for (;;) {
        const { done, value } = await lecteur.read();
        if (done) break;
        reste += decodeur.decode(value, { stream: true });
        const lignes = reste.split("\n");
        reste = lignes.pop() ?? "";
        for (const ligne of lignes.filter(Boolean)) {
          const m = JSON.parse(ligne) as { t: string; v?: string; sources?: MemorySource[] };
          if (m.t === "delta") maj((x) => ({ ...x, reponse: { answer: (x.reponse?.answer ?? "") + m.v, sources: [] } }));
          else if (m.t === "fin") maj((x) => ({ ...x, reponse: { answer: x.reponse?.answer ?? "", sources: m.sources ?? [] } }));
          else if (m.t === "erreur") maj((x) => ({ question: x.question, erreur: m.v }));
        }
      }
    } catch {
      if (!controleur.signal.aborted) maj((x) => ({ question: x.question, erreur: "L'assistant est indisponible, réessaie dans un instant." }));
    } finally {
      setAttente(false);
      arret.current = null;
    }
  }

  const mention = mentionEnCours(question);
  const jourCourt = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });
  const options: { cle: string; titre: string; detail?: string; choisir: () => void }[] = !mention
    ? []
    : mention.car === "#"
      ? evenements
          .filter((e) => correspond(e.titre, mention.filtre))
          .slice(0, 6)
          .map((e) => ({
            cle: e.id,
            titre: e.titre,
            detail: jourCourt(e.debut),
            choisir: () => setQuestion(`${question.slice(0, mention.debut)}#${e.titre} `),
          }))
      : actions
          .filter((a) => correspond(a.titre, mention.filtre))
          .map((a) => ({ cle: a.id, titre: a.titre, choisir: () => router.push(a.href) }));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,48rem)_20rem] lg:items-start">
    <div className="flex min-w-0 flex-col gap-4">
      {echanges.length === 0 && (
        <Card>
          <p className="mb-3 text-2xl font-titre">Quel événement préparez-vous aujourd&apos;hui ?</p>
          {evenements.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {evenements.slice(0, 4).map((e) => (
                <Button key={e.id} type="button" variant="doux" onClick={() => setQuestion(`Que dois-je préparer pour #${e.titre} ? `)}>
                  {e.titre}
                </Button>
              ))}
            </div>
          )}
          <p className="mb-3 font-semibold">Ou essaie par exemple :</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <Button key={s} type="button" variant="secondaire" disabled={attente} onClick={() => envoyer(null, s)}>
                {s}
              </Button>
            ))}
          </div>
        </Card>
      )}
      {echanges.map((x, i) => (
        <div key={i} className="flex flex-col gap-2" aria-live={i === echanges.length - 1 ? "polite" : undefined}>
          <p className="self-end rounded-carte bg-moutarde px-4 py-2 font-semibold">{x.question}</p>
          <Card ombre>
            {x.erreur ? (
              <p role="alert" className="text-terracotta">{x.erreur}</p>
            ) : (
              <>
                <p className="whitespace-pre-wrap">
                  {sansMarkdown(x.reponse?.answer ?? "") ||
                    (attente && i === echanges.length - 1 ? "L'assistant cherche dans les documents…" : "")}
                </p>
                {!(attente && i === echanges.length - 1) && (
                  <Retour question={x.question} reponse={x.reponse?.answer ?? ""} trouve={!!x.reponse?.sources.length} />
                )}
                {!!x.reponse?.sources.length && (
                  <ul className="mt-4 flex flex-col gap-2 border-t border-trait/20 pt-3">
                    {x.reponse.sources.map((s) => (
                      <li key={s.documentId} className="text-sm">
                        <button
                          type="button"
                          aria-pressed={ouverte?.documentId === s.documentId}
                          onClick={() => setOuverte(ouverte?.documentId === s.documentId ? null : s)}
                          className="underline decoration-moutarde decoration-2"
                        >
                          <Badge ton={ouverte?.documentId === s.documentId ? "moutarde" : "sable"}>{s.title}</Badge>
                        </button>
                        <p className="mt-1 text-brun/70">{s.excerpt}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </Card>
        </div>
      ))}
      {options.length > 0 && (
        <ul role="listbox" aria-label={mention?.car === "#" ? "Événements" : "Actions"} className="flex flex-col rounded-carte border border-trait bg-papier p-1 shadow-carte">
          {options.map((o) => (
            <li key={o.cle} role="option" aria-selected={false}>
              <button type="button" onClick={o.choisir} className="w-full rounded-bouton px-3 py-2 text-left hover:bg-sable">
                <span className="font-semibold">{o.titre}</span>
                {o.detail && <span className="ml-2 text-sm">{o.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => envoyer(e)} className="flex items-end gap-2">
        <div className="flex-1">
          <Input
            id="question"
            label="Ta question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Pose ta question · # pour un événement · @ pour une action"
            maxLength={1000}
          />
        </div>
        <Dictee onTexte={setQuestion} disabled={attente} />
        {attente ? (
          <Button type="button" variant="secondaire" onClick={() => arret.current?.abort()}>
            Arrêter
          </Button>
        ) : (
          <Button disabled={!question.trim()}>Demander</Button>
        )}
        {echanges.length > 0 && (
          <Button type="button" variant="secondaire" disabled={attente} onClick={() => {
              setEchanges([]);
              convId.current = null;
              sauves.current = 0;
            }}>
            Nouvelle conversation
          </Button>
        )}
      </form>
    </div>
    {ouverte && (
      <aside aria-label="Passage source" className="lg:sticky lg:top-4">
        <Card ombre className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-xl break-words">{ouverte.title}</h2>
            <Button type="button" variant="secondaire" onClick={() => setOuverte(null)} aria-label="Fermer le passage">
              ×
            </Button>
          </div>
          <p className="text-sm font-semibold">Passage utilisé pour répondre :</p>
          <blockquote className="whitespace-pre-wrap text-sm">
            <mark className="surligne box-decoration-clone leading-relaxed">{ouverte.excerpt}</mark>
          </blockquote>
          <Link href={`/cloud?doc=${ouverte.documentId}`} className="font-semibold text-terracotta underline">
            Ouvrir le document
          </Link>
        </Card>
      </aside>
    )}
    </div>
  );
}
