"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Badge, Button, Input } from "@/components/ui";
import { ajouterLigne, lireLignes, modifierLigne, supprimerLigne, type Genre, type Ligne } from "./notes-live";

const GENRES: { id: Genre; label: string; ton: "sable" | "moutarde" | "terracotta" }[] = [
  { id: "note", label: "Note", ton: "sable" },
  { id: "decision", label: "Décision", ton: "moutarde" },
  { id: "action", label: "Action", ton: "terracotta" },
];
const DELAI = 2500;

/** Compte rendu partagé : chaque ligne apparaît chez tous les membres en quelques secondes (relevé tant que l'onglet est visible). */
export function NotesLive({ reunionId, bureau }: { reunionId: string; bureau: boolean }) {
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [moi, setMoi] = useState<string | null>(null);
  const [genre, setGenre] = useState<Genre>("note");
  const [saisie, setSaisie] = useState("");
  const [edition, setEdition] = useState<{ id: string; texte: string } | null>(null);
  const [erreur, setErreur] = useState(false);
  const [, demarrer] = useTransition();
  const fin = useRef<HTMLDivElement>(null);
  const occupe = useRef(false);

  const rafraichir = useCallback(async () => {
    if (occupe.current || document.hidden) return;
    occupe.current = true;
    try {
      const r = await lireLignes(reunionId);
      setLignes(r.lignes);
      setMoi(r.moi);
    } catch {
      /* réseau coupé : on réessaie au prochain tour */
    } finally {
      occupe.current = false;
    }
  }, [reunionId]);

  useEffect(() => {
    void rafraichir();
    const minuterie = setInterval(rafraichir, DELAI);
    document.addEventListener("visibilitychange", rafraichir);
    return () => {
      clearInterval(minuterie);
      document.removeEventListener("visibilitychange", rafraichir);
    };
  }, [rafraichir]);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: "nearest" });
  }, [lignes.length]);

  function ajouter(e: React.FormEvent) {
    e.preventDefault();
    const texte = saisie.trim();
    if (!texte) return;
    setSaisie("");
    setErreur(false);
    // Affichage immédiat, remplacé par la version du serveur au prochain relevé.
    setLignes((l) => [...l, { id: `tmp-${Date.now()}`, genre, contenu: texte, auteur: "Moi", auteurId: moi ?? "", maj: new Date().toISOString() }]);
    demarrer(async () => {
      const ok = await ajouterLigne(reunionId, genre, texte);
      if (!ok) setErreur(true);
      await rafraichir();
    });
  }

  function enregistrer() {
    if (!edition) return;
    const { id, texte } = edition;
    setEdition(null);
    demarrer(async () => {
      if (!(await modifierLigne(id, texte))) setErreur(true);
      await rafraichir();
    });
  }

  function retirer(id: string) {
    setLignes((l) => l.filter((x) => x.id !== id));
    demarrer(async () => {
      if (!(await supprimerLigne(id))) setErreur(true);
      await rafraichir();
    });
  }

  return (
    <section aria-label="Compte rendu partagé" className="flex h-full min-h-0 flex-col gap-3">
      <h3 className="text-xl">Compte rendu partagé</h3>
      <p className="text-sm">Tout le monde écrit ici en même temps ; les lignes s&apos;affichent chez chacun en quelques secondes.</p>
      <ul className="flex max-h-[46vh] min-h-24 flex-1 flex-col gap-2 overflow-y-auto pr-1" aria-live="polite">
        {lignes.length === 0 && <li className="text-brun/70">Rien d&apos;écrit pour l&apos;instant.</li>}
        {lignes.map((l) => {
          const g = GENRES.find((x) => x.id === l.genre)!;
          const peut = l.auteurId === moi || bureau;
          return (
            <li key={l.id} className="rounded-bouton border border-trait bg-papier px-3 py-2">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-sm">
                <Badge ton={g.ton}>{g.label}</Badge>
                <span className="font-semibold">{l.auteur}</span>
              </div>
              {edition?.id === l.id ? (
                <div className="flex gap-2">
                  <Input id={`edit-${l.id}`} aria-label="Modifier la ligne" value={edition.texte} maxLength={1000} onChange={(e) => setEdition({ id: l.id, texte: e.target.value })} />
                  <Button type="button" onClick={enregistrer}>OK</Button>
                </div>
              ) : (
                <p className="break-words whitespace-pre-wrap">{l.contenu}</p>
              )}
              {peut && !l.id.startsWith("tmp-") && edition?.id !== l.id && (
                <div className="mt-1 flex gap-3 text-sm font-semibold">
                  <button type="button" className="underline" onClick={() => setEdition({ id: l.id, texte: l.contenu })}>Modifier</button>
                  <button type="button" className="underline" onClick={() => retirer(l.id)}>Retirer</button>
                </div>
              )}
            </li>
          );
        })}
        <div ref={fin} />
      </ul>
      {erreur && <p role="alert" className="text-terracotta">Une ligne n&apos;a pas pu être enregistrée.</p>}
      <form onSubmit={ajouter} className="flex flex-col gap-2">
        <div role="group" aria-label="Type de ligne" className="flex gap-2">
          {GENRES.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={genre === g.id}
              onClick={() => setGenre(g.id)}
              className={`rounded-full border px-3 py-1 text-sm font-semibold ${genre === g.id ? "border-brun bg-moutarde" : "border-trait hover:bg-sable"}`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input id="ligne" aria-label="Nouvelle ligne" value={saisie} maxLength={1000} placeholder="Écrire une note, une décision, une action…" onChange={(e) => setSaisie(e.target.value)} />
          <Button disabled={!saisie.trim()}>Ajouter</Button>
        </div>
      </form>
    </section>
  );
}
