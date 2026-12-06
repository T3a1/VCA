"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icone, type NomIcone } from "./Icone";
import { Mascotte } from "./Mascotte";

/** `aussi` : autres préfixes de pages qui rendent ce lien actif (sous-pages d'un module). */
export type LienNav = { href: string; label: string; icone?: NomIcone; aussi?: string[]; masque?: boolean };
export type GroupeNav = { titre: string | null; liens: LienNav[] };

const sous = (chemin: string, racine: string) => chemin === racine || chemin.startsWith(`${racine}/`);
const estActif = (chemin: string, l: LienNav) => [l.href, ...(l.aussi ?? [])].some((r) => sous(chemin, r));

export function AppLayout({
  liens,
  groupes,
  entete,
  children,
}: {
  /** Liste plate (pages sans menu groupé). Ignorée si `groupes` est fourni. */
  liens?: LienNav[];
  groupes?: GroupeNav[];
  entete?: ReactNode;
  children: ReactNode;
}) {
  const [ouvert, setOuvert] = useState(false);
  const chemin = usePathname() ?? "";
  const menu: GroupeNav[] = groupes ?? [{ titre: null, liens: liens ?? [] }];
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-bouton focus:bg-moutarde focus:px-3 focus:py-2 focus:font-semibold focus:text-brun"
      >
        Aller au contenu
      </a>
      <aside className="flex shrink-0 flex-col border-b border-sable bg-papier p-3 text-brun md:border-b-0 md:border-r md:sticky md:top-0 md:h-screen md:w-60 md:overflow-y-auto md:p-5 print:hidden">
        <div className="flex items-center justify-between">
          <Link href="/accueil" className="font-titre text-2xl font-semibold text-terracotta">
            AssoHUB
          </Link>
          <button
            type="button"
            aria-expanded={ouvert}
            aria-controls="nav-principale"
            onClick={() => setOuvert((o) => !o)}
            className="rounded-bouton border border-trait px-3 py-1 text-sm font-semibold md:hidden"
          >
            {ouvert ? "Fermer" : "Menu"}
          </button>
        </div>
        <nav
          id="nav-principale"
          aria-label="Navigation principale"
          className={`mt-4 max-h-[70vh] flex-col gap-1 overflow-y-auto md:mt-8 md:flex md:max-h-none md:overflow-visible ${ouvert ? "flex" : "hidden"}`}
          onClick={() => setOuvert(false)}
        >
          {menu.map((g, i) => {
            // Un groupe dont tous les liens sont retirés se replie avec eux.
            const replie = g.liens.every((l) => l.masque);
            return (
            <div
              key={g.titre ?? `groupe-${i}`}
              inert={replie}
              className={`grid transition-all duration-500 ease-out motion-reduce:transition-none ${
                replie ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
              }`}
            >
            <div className={`flex min-h-0 flex-col overflow-hidden ${i > 0 ? "mt-2 border-t border-sable pt-2" : ""}`}>
              {g.titre && <p className="px-3 pt-1 text-xs font-semibold uppercase tracking-wide text-brun/60">{g.titre}</p>}
              {g.liens.map((l) => {
                const actif = estActif(chemin, l);
                return (
                  <div
                    key={l.href}
                    inert={l.masque}
                    className={`grid transition-all duration-500 ease-out motion-reduce:transition-none ${
                      l.masque ? "grid-rows-[0fr] -translate-x-6 opacity-0" : "grid-rows-[1fr] opacity-100"
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <Link
                        href={l.href}
                        aria-current={actif ? "page" : undefined}
                        className={`mb-1 flex items-center gap-2 rounded-bouton px-3 py-2 font-semibold transition hover:translate-x-1 hover:bg-sable ${actif ? "bg-moutarde/60" : ""}`}
                      >
                        {l.icone && <Icone nom={l.icone} className="size-4" />}
                        {l.label}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
            </div>
            );
          })}
        </nav>
        <Mascotte className="mt-auto hidden w-32 self-end pt-4 md:block" />
      </aside>
      <main id="contenu" tabIndex={-1} className="apparition min-w-0 flex-1 p-4 focus:outline-none md:p-8">
        {entete}
        {children}
      </main>
    </div>
  );
}
