"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { MODULES } from "@/lib/modules";
import { contient, nettoyer } from "@/lib/recherche/texte";
import type { Section } from "./types";

type Entree = { href: string; titre: string; detail?: string; icone: NomIcone };

const ACTIONS: Entree[] = [
  { href: "/cloud", titre: "Déposer un document", icone: "plus" },
  { href: "/evenements", titre: "Créer un événement", icone: "calendrier" },
  { href: "/assistant", titre: "Poser une question à l'assistant", icone: "message" },
  { href: "/cloud/acces", titre: "Transférer un accès", icone: "cle" },
  { href: "/passation", titre: "Préparer la passation", icone: "fleche" },
];

const PAGES: Entree[] = MODULES.filter((m) => m.id !== "recherche").map((m) => ({
  href: m.routes[0],
  titre: m.nom,
  detail: m.description,
  icone: m.icone,
}));

const ICONES: Record<string, NomIcone> = {
  "Événements de l'espace": "calendrier", Documents: "document", Wiki: "livre", Membres: "personnes", Obligations: "tampon", Aide: "cloche" };

/** Lanceur plein écran : Ctrl+K (ou ⌘K), le bouton de l'en-tête (événement `palette:ouvrir`) ou un lien /recherche. */
export function Palette({ masques = [] }: { masques?: string[] }) {
  const router = useRouter();
  const fenetre = useRef<HTMLDialogElement>(null);
  const [saisie, setSaisie] = useState("");
  const [choix, setChoix] = useState(0);
  const [reponse, setReponse] = useState<{ q: string; sections: Section[]; erreur?: boolean }>({ q: "", sections: [] });
  const q = nettoyer(saisie);

  useEffect(() => {
    const ouvrir = () => {
      setSaisie("");
      setChoix(0);
      fenetre.current?.showModal();
    };
    const clavier = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      // Raccourcis désactivés dans Options : le bouton Rechercher reste utilisable.
      try {
        if (JSON.parse(localStorage.getItem("options") ?? "{}").raccourcis === false) return;
      } catch {
        /* stockage illisible : raccourcis actifs */
      }
      e.preventDefault();
      if (fenetre.current?.open) fenetre.current.close();
      else ouvrir();
    };
    // En capture, avant le lien Next : le clic simple ouvre la palette, Ctrl+clic garde la page.
    const clic = (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (!(e.target as Element).closest?.('a[href="/recherche"]')) return;
      e.preventDefault();
      ouvrir();
    };
    window.addEventListener("keydown", clavier);
    window.addEventListener("palette:ouvrir", ouvrir);
    document.addEventListener("click", clic, true);
    return () => {
      window.removeEventListener("keydown", clavier);
      window.removeEventListener("palette:ouvrir", ouvrir);
      document.removeEventListener("click", clic, true);
    };
  }, []);

  useEffect(() => {
    if (q.length < 2) return;
    const annulation = new AbortController();
    const attente = setTimeout(async () => {
      try {
        const r = await fetch(`/recherche/resultats?q=${encodeURIComponent(q)}`, { signal: annulation.signal });
        if (!r.ok) throw new Error(String(r.status));
        setReponse({ q, sections: await r.json() });
      } catch {
        if (!annulation.signal.aborted) setReponse({ q, sections: [], erreur: true });
      }
    }, 200);
    return () => {
      clearTimeout(attente);
      annulation.abort();
    };
  }, [q]);

  const masque = (href: string) => masques.some((r) => href === r || href.startsWith(`${r}/`));
  const filtrer = (entrees: Entree[]) => entrees.filter((e) => !masque(e.href) && contient(e.titre, q));
  const cherche = q.length >= 2 && reponse.q !== q;
  const groupes: { titre: string; entrees: Entree[] }[] = [
    { titre: "Actions", entrees: filtrer(ACTIONS) },
    ...(q.length >= 2 && reponse.q === q
      ? reponse.sections.map((s) => ({
          titre: s.titre,
          entrees: s.resultats.map((r) => ({ ...r, icone: ICONES[s.titre] ?? ("calendrier" as const) })),
        }))
      : []),
    { titre: "Aller à", entrees: filtrer(PAGES) },
    ...(q
      ? [
          {
            titre: "Assistant",
            entrees: [
              { href: `/assistant?q=${encodeURIComponent(q)}`, titre: `Demander « ${q} »`, icone: "message" as const },
            ],
          },
        ]
      : []),
  ].filter((g) => g.entrees.length > 0);
  const entrees = groupes.flatMap((g) => g.entrees);
  const actif = Math.min(choix, entrees.length - 1);

  useEffect(() => {
    document.getElementById(`palette-${actif}`)?.scrollIntoView({ block: "nearest" });
  }, [actif]);

  const aller = (href: string) => {
    fenetre.current?.close();
    router.push(href);
  };

  const touche = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const pas = e.key === "ArrowDown" ? 1 : -1;
      setChoix((actif + pas + entrees.length) % entrees.length || 0);
    } else if (e.key === "Enter" && entrees[actif]) {
      e.preventDefault();
      aller(entrees[actif].href);
    }
  };

  let rang = 0;
  return (
    <dialog
      ref={fenetre}
      aria-label="Recherche et actions"
      // Un clic sur le fond (hors du contenu) ferme.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="mx-auto mt-[10vh] w-[min(42rem,calc(100%-1.5rem))] rounded-carte border border-trait bg-papier p-0 text-brun shadow-carte backdrop:bg-brun/60 backdrop:backdrop-blur-sm print:hidden"
    >
      <div className="flex max-h-[75vh] flex-col">
        <div className="flex items-center gap-3 border-b border-trait px-4">
          <Icone nom="recherche" />
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-liste"
            aria-activedescendant={entrees.length ? `palette-${actif}` : undefined}
            aria-label="Rechercher ou lancer une action"
            placeholder="Rechercher ou lancer une action…"
            value={saisie}
            maxLength={60}
            onChange={(e) => {
              setSaisie(e.target.value);
              setChoix(0);
            }}
            onKeyDown={touche}
            className="min-w-0 flex-1 bg-transparent py-4 text-lg focus:outline-none"
          />
          <button type="button" onClick={() => fenetre.current?.close()} className="rounded border border-trait px-2 text-xs font-semibold">
            Échap
          </button>
        </div>

        <ul id="palette-liste" role="listbox" aria-label="Résultats" className="min-h-0 flex-1 overflow-y-auto p-2">
          {groupes.map((g) => (
            <li key={g.titre} role="presentation">
              <p className="px-3 pt-2 pb-1 text-xs font-semibold uppercase">{g.titre}</p>
              <ul role="presentation">
                {g.entrees.map((e) => {
                  const i = rang++;
                  return (
                    <li
                      key={`${e.href}-${i}`}
                      id={`palette-${i}`}
                      role="option"
                      aria-selected={i === actif}
                      onMouseMove={() => setChoix(i)}
                      onClick={() => aller(e.href)}
                      className={`flex cursor-pointer items-center gap-3 rounded-bouton px-3 py-2 ${i === actif ? "bg-moutarde" : ""}`}
                    >
                      <Icone nom={e.icone} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{e.titre}</span>
                        {e.detail && <span className="block truncate text-sm">{e.detail}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>

        <p role="status" className="flex flex-wrap justify-between gap-2 border-t border-trait px-4 py-2 text-xs">
          <span>
            {cherche
              ? "Recherche…"
              : reponse.erreur && q.length >= 2
                ? "Recherche indisponible, réessaie."
                : `${entrees.length} proposition(s)`}
          </span>
          <span>↑↓ choisir · Entrée ouvrir · Ctrl+K fermer</span>
        </p>
      </div>
    </dialog>
  );
}
