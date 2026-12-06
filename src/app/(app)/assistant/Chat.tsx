"use client";

import { sansMarkdown } from "@/lib/texte";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Badge, Button, Card, Input } from "@/components/ui";
import type { MemorySource } from "@/lib/ai";
import { correspond, developper, mentionEnCours, type ActionMention, type EvenementMention } from "@/lib/assistant/mentions";
import { LIBELLES, lireCommande, type Proposition, type TypeAction } from "@/lib/assistant/propositions";
import { confirmerAction, proposerAction } from "./actions";
import { Dictee } from "./Dictee";
import { sauvegarderConversation, type EchangeSauve } from "./historique";
import { Retour } from "./Retour";

const SUGGESTIONS_PAR_DEFAUT = [
  "Quel budget a été validé pour le gala ?",
  "Qui est le traiteur et à quel tarif ?",
  "Comment faire une demande de remboursement ?",
  "Quels sont les contacts clés à connaître ?",
];

type ActionEtat = { type: TypeAction; etat: "prepare" | "propose" | "enCours" | "cree" | "annule"; proposition?: Proposition; message?: string; href?: string };
type Echange = { question: string; reponse?: { answer: string; sources: MemorySource[] }; erreur?: string; action?: ActionEtat };

const JOUR_HEURE = (iso: string) => {
  const [d, h] = iso.split("T");
  return `${d.split("-").reverse().join("/")} à ${h.replace(":", " h ")}`;
};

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

  const majAt = (i: number, fn: (e: Echange) => Echange) => setEchanges((prev) => prev.map((x, j) => (j === i ? fn(x) : x)));

  /** « @Créer une tâche … » : l'IA prépare l'action, une carte demande confirmation avant toute écriture. */
  async function preparerAction(q: string, cmd: { type: TypeAction; texte: string }) {
    setQuestion("");
    const rang = echanges.length;
    setEchanges((prev) => [...prev, { question: q, action: { type: cmd.type, etat: "prepare" } }]);
    setAttente(true);
    const r = await proposerAction(cmd.type, cmd.texte).catch(() => ({ error: "L'assistant est indisponible, réessaie dans un instant." }));
    majAt(rang, (x) => ("error" in r ? { question: x.question, erreur: r.error } : { ...x, action: { type: cmd.type, etat: "propose", proposition: r.proposition } }));
    setAttente(false);
  }

  async function confirmer(rang: number, proposition: Proposition) {
    majAt(rang, (x) => ({ ...x, action: { ...x.action!, etat: "enCours" } }));
    const r = await confirmerAction(proposition).catch(() => ({ error: "Connexion interrompue." }));
    majAt(rang, (x) =>
      "error" in r
        ? { ...x, action: { ...x.action!, etat: "propose", message: r.error } }
        : { ...x, reponse: { answer: r.message, sources: [] }, action: { ...x.action!, etat: "cree", message: r.message, href: r.href } },
    );
  }

  async function envoyer(e: React.FormEvent | null, texte?: string) {
    e?.preventDefault();
    const q = (texte ?? question).trim();
    if (!q || attente) return;
    const commande = lireCommande(q);
    if (commande) return preparerAction(q, commande);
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
          .map((a) => ({
            cle: a.id,
            titre: a.titre,
            // Les actions que l'assistant sait exécuter s'écrivent dans la question ; les autres ouvrent leur page.
            choisir: () => (a.id === "tache" || a.id === "reunion" || a.id === "annonce" ? setQuestion(`@${a.titre} `) : router.push(a.href)),
          }));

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
            ) : x.action ? (
              <div className="flex flex-col gap-3">
                <p className="text-xl font-titre">{LIBELLES[x.action.type]}</p>
                {x.action.etat === "prepare" && <p>Je prépare l&apos;action…</p>}
                {x.action.proposition && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                    <dt className="font-semibold">Titre</dt>
                    <dd className="break-words">{x.action.proposition.titre}</dd>
                    {x.action.proposition.type === "tache" && (
                      <>
                        <dt className="font-semibold">Responsable</dt>
                        <dd>
                          {x.action.proposition.candidats ? (
                            <select
                              aria-label="Responsable"
                              className="rounded-bouton border border-trait bg-papier px-2 py-1"
                              value={x.action.proposition.responsableId ?? ""}
                              onChange={(ev) => {
                                const choisi = x.action!.proposition as Extract<Proposition, { type: "tache" }>;
                                const m = choisi.candidats?.find((c) => c.id === ev.target.value);
                                majAt(i, (e) => ({ ...e, action: { ...e.action!, proposition: { ...choisi, responsableId: m?.id ?? null, responsableNom: m?.nom ?? null } } }));
                              }}
                            >
                              <option value="">Choisir : « {x.action.proposition.responsableNom} » correspond à {x.action.proposition.candidats.length} membres</option>
                              {x.action.proposition.candidats.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                            </select>
                          ) : (
                            (x.action.proposition.responsableNom ?? "Sans responsable")
                          )}
                        </dd>
                        <dt className="font-semibold">Échéance</dt>
                        <dd>{x.action.proposition.echeance ? x.action.proposition.echeance.split("-").reverse().join("/") : "Aucune"}</dd>
                      </>
                    )}
                    {x.action.proposition.type === "annonce" && (
                      <>
                        <dt className="font-semibold">Message</dt>
                        <dd className="whitespace-pre-wrap break-words">{x.action.proposition.message}</dd>
                      </>
                    )}
                    {x.action.proposition.type === "reunion" && (
                      <>
                        <dt className="font-semibold">Quand</dt>
                        <dd>{JOUR_HEURE(x.action.proposition.debut)}</dd>
                        <dt className="font-semibold">Lieu</dt>
                        <dd>{x.action.proposition.lieu ?? "Non précisé"}</dd>
                      </>
                    )}
                  </dl>
                )}
                {x.action.proposition?.type === "tache" && x.action.proposition.doublon && (
                  <p role="alert" className="text-terracotta">Ressemble à la tâche existante « {x.action.proposition.doublon} » : confirme seulement si c&apos;est bien une autre tâche.</p>
                )}
                {x.action.message && x.action.etat === "propose" && <p role="alert" className="text-terracotta">{x.action.message}</p>}
                {(x.action.etat === "propose" || x.action.etat === "enCours") && x.action.proposition && (
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" disabled={x.action.etat === "enCours"} onClick={() => confirmer(i, x.action!.proposition!)}>
                      {x.action.etat === "enCours" ? "Création…" : "Confirmer"}
                    </Button>
                    <Button type="button" variant="secondaire" disabled={x.action.etat === "enCours"} onClick={() => majAt(i, (e) => ({ ...e, action: { ...e.action!, etat: "annule" } }))}>
                      Annuler
                    </Button>
                  </div>
                )}
                {x.action.etat === "cree" && (
                  <p>
                    {x.action.message}{" "}
                    <Link href={x.action.href ?? "/"} className="font-semibold underline">Ouvrir</Link>
                  </p>
                )}
                {x.action.etat === "annule" && <p>Action annulée : rien n&apos;a été créé.</p>}
              </div>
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
