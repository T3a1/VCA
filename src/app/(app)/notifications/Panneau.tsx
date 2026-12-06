"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icone } from "@/components/ui/Icone";

type Notif = { type: string; titre: string; detail: string; href: string; reste: number };
const CLE_VUES = "notifications-vues";
const cleDe = (n: Notif) => `${n.type}|${n.titre}|${n.href}`;
const lireVues = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(CLE_VUES) ?? "[]");
  } catch {
    return [];
  }
};
/** Prévient le bouton de l'en-tête du nombre de notifications non lues. */
const annoncer = (n: number) => window.dispatchEvent(new CustomEvent("notifications:compte", { detail: n }));

type Etat = { chargement: boolean; erreur: boolean; asso: string | null; liste: Notif[] };

/** Panneau de notifications superposé, comme la palette de recherche : ouvert par le bouton de l'en-tête ou un lien vers le centre. */
export function Panneau() {
  const routeur = useRouter();
  const fenetre = useRef<HTMLDialogElement>(null);
  const [etat, setEtat] = useState<Etat>({ chargement: true, erreur: false, asso: null, liste: [] });

  async function charger(): Promise<Notif[] | null> {
    setEtat((e) => ({ ...e, chargement: true, erreur: false }));
    try {
      const r = await fetch("/notifications/liste", { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as { asso: string | null; notifications: Notif[] };
      setEtat({ chargement: false, erreur: false, asso: j.asso, liste: j.notifications });
      return j.notifications;
    } catch {
      setEtat((e) => ({ ...e, chargement: false, erreur: true }));
      return null;
    }
  }

  useEffect(() => {
    const ouvrir = () => {
      fenetre.current?.showModal();
      // Ouvrir le panneau vaut lecture : tout ce qui est affiché est marqué comme vu.
      void charger().then((liste) => {
        if (!liste) return;
        try {
          localStorage.setItem(CLE_VUES, JSON.stringify(liste.map(cleDe)));
        } catch {
          /* stockage indisponible : le compteur reviendra */
        }
        annoncer(0);
      });
    };
    // En capture, avant le lien Next : le clic simple ouvre le panneau, Ctrl+clic garde la page.
    const clic = (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (!(e.target as Element).closest?.('a[href="/notifications/centre"]')) return;
      e.preventDefault();
      ouvrir();
    };
    // Compteur de non lues, calculé un peu après l'affichage pour ne pas ralentir la page.
    const attente = setTimeout(async () => {
      try {
        const r = await fetch("/notifications/liste", { cache: "no-store" });
        if (!r.ok) return;
        const j = (await r.json()) as { notifications: Notif[] };
        const vues = new Set(lireVues());
        annoncer(j.notifications.filter((n) => !vues.has(cleDe(n))).length);
      } catch {
        /* pas de pastille plutôt qu'une erreur */
      }
    }, 1500);
    window.addEventListener("notifications:ouvrir", ouvrir);
    document.addEventListener("click", clic, true);
    return () => {
      clearTimeout(attente);
      window.removeEventListener("notifications:ouvrir", ouvrir);
      document.removeEventListener("click", clic, true);
    };
  }, []);

  const aller = (href: string) => {
    fenetre.current?.close();
    routeur.push(href);
  };

  return (
    <dialog
      ref={fenetre}
      aria-label="Notifications"
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="mb-auto ml-auto mr-3 mt-16 w-[min(26rem,calc(100%-1.5rem))] md:mr-6 rounded-carte border border-trait bg-papier p-0 text-brun shadow-carte backdrop:bg-brun/60 open:animate-[entree-carte_260ms_ease-out] motion-reduce:open:animate-none"
    >
      <div className="flex max-h-[75vh] flex-col">
        <div className="flex items-center gap-3 border-b border-trait px-4 py-3">
          <Icone nom="cloche" />
          <h2 className="min-w-0 flex-1 text-xl">
            Notifications
            {etat.asso && <span className="block text-sm font-normal">{etat.asso}</span>}
          </h2>
          <button type="button" onClick={() => fenetre.current?.close()} className="rounded border border-brun px-2 text-xs font-semibold">
            Échap
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2" aria-live="polite">
          {etat.chargement && <p className="p-4">Chargement…</p>}
          {!etat.chargement && etat.erreur && (
            <p role="alert" className="p-4 text-terracotta">
              Notifications indisponibles pour le moment.{" "}
              <button type="button" onClick={() => void charger()} className="font-semibold underline">Réessayer</button>
            </p>
          )}
          {!etat.chargement && !etat.erreur && etat.liste.length === 0 && <p className="p-4">Rien à signaler pour le moment.</p>}
          <ul className="flex flex-col gap-1">
            {etat.liste.map((n, i) => (
              <li key={`${n.href}-${i}`}>
                <button
                  type="button"
                  onClick={() => aller(n.href)}
                  className="flex w-full flex-wrap items-center gap-2 rounded-bouton px-3 py-2 text-left hover:bg-sable"
                >
                  <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${n.reste < 0 || n.type === "Conflit" ? "bg-terracotta text-papier" : "bg-moutarde"}`}>{n.type}</span>
                  <span className="min-w-0 flex-1 font-semibold break-words">{n.titre}</span>
                  <span className="text-sm">{n.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  );
}
