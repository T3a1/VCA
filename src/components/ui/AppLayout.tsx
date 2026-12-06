"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icone, type NomIcone } from "./Icone";
import { traduire, type Lang } from "@/i18n";
import { seDeconnecter } from "@/lib/auth/actions";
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
  lang = "fr",
  children,
}: {
  /** Liste plate (pages sans menu groupé). Ignorée si `groupes` est fourni. */
  liens?: LienNav[];
  groupes?: GroupeNav[];
  entete?: ReactNode;
  lang?: Lang;
  children: ReactNode;
}) {
  const [ouvert, setOuvert] = useState(false);
  const chemin = usePathname() ?? "";
  const menu: GroupeNav[] = groupes ?? [{ titre: null, liens: liens ?? [] }];
  const [replies, setReplies] = useState<string[]>([]);
  // Rubriques repliées : mémorisées dans le navigateur ; celle de la page ouverte reste toujours dépliée.
  useEffect(() => {
    try {
      setReplies(JSON.parse(localStorage.getItem("nav-replies") ?? "[]"));
    } catch {
      /* stockage indisponible : tout reste déplié */
    }
  }, []);
  function basculer(titre: string) {
    setReplies((r) => {
      const suite = r.includes(titre) ? r.filter((t) => t !== titre) : [...r, titre];
      try {
        localStorage.setItem("nav-replies", JSON.stringify(suite));
      } catch {
        /* ignoré */
      }
      return suite;
    });
  }
  // Barre basse du mobile : les accès les plus fréquents, parmi ceux que le rôle voit.
  const tous = menu.flatMap((g) => g.liens.filter((l) => !l.masque));
  const barre = ["/accueil", "/assistant", "/evenements", "/reunions", "/taches"]
    .map((h) => tous.find((l) => l.href === h))
    .filter((l): l is LienNav => !!l)
    .slice(0, 4);
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-bouton focus:bg-moutarde focus:px-3 focus:py-2 focus:font-semibold focus:text-brun"
      >
        {traduire("Aller au contenu", lang)}
      </a>
      <aside className="sticky top-0 z-30 flex shrink-0 flex-col border-b border-sable bg-papier px-4 py-2 text-brun md:border-b-0 md:border-r md:h-screen md:w-60 md:overflow-y-auto md:p-5 print:hidden">
        <div className="flex items-center justify-between">
          <Link href="/accueil" className="font-titre text-2xl font-semibold text-terracotta">
            AssoHUB
          </Link>
        </div>
        <nav
          id="nav-principale"
          aria-label={traduire("Navigation principale", lang)}
          className={`flex-col gap-1 md:static md:mt-8 md:flex md:max-h-none md:overflow-visible md:bg-transparent md:p-0 ${ouvert ? "fixed inset-0 z-50 flex overflow-y-auto bg-fond px-4 pb-24 pt-4" : "hidden"}`}
          onClick={() => setOuvert(false)}
        >
          <div className="mb-2 flex items-center justify-between md:hidden">
            <span className="font-titre text-2xl font-semibold text-terracotta">AssoHUB</span>
          </div>
          {menu.map((g, i) => {
            // Un groupe dont tous les liens sont retirés se replie avec eux.
            const replie = g.liens.every((l) => l.masque);
            const plie = !!g.titre && replies.includes(g.titre) && !g.liens.some((l) => estActif(chemin, l));
            return (
            <div
              key={g.titre ?? `groupe-${i}`}
              inert={replie}
              className={`grid transition-all duration-500 ease-out motion-reduce:transition-none ${
                replie ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
              }`}
            >
            <div className={`flex min-h-0 flex-col overflow-hidden ${i > 0 ? "mt-2 border-t border-sable pt-2" : ""}`}>
              {g.titre && (
                <button
                  type="button"
                  aria-expanded={!plie}
                  onClick={(e) => {
                    e.stopPropagation();
                    basculer(g.titre!);
                  }}
                  className="flex w-full items-center justify-between gap-2 px-3 pt-1 text-left text-xs font-semibold uppercase tracking-wide whitespace-nowrap text-brun/60"
                >
                  {g.titre}
                  <span aria-hidden>{plie ? "+" : "−"}</span>
                </button>
              )}
              {!plie && g.liens.map((l) => {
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
                        className={`group relative mb-1 flex items-center gap-2 rounded-bouton px-3 py-2 font-semibold transition duration-200 hover:bg-sable motion-safe:active:scale-[0.97] ${
                          actif ? "bg-moutarde/60 before:absolute before:inset-y-2 before:left-0 before:w-1 before:origin-center before:rounded-full before:bg-terracotta motion-safe:before:animate-[barre-active_320ms_cubic-bezier(0.22,1,0.36,1)]" : ""
                        }`}
                      >
                        {l.icone && <Icone nom={l.icone} className="size-4 transition-transform duration-200 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-125" />}
                        <span className="transition-transform duration-200 motion-safe:group-hover:translate-x-0.5">{l.label}</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
            </div>
            );
          })}
          <div className="mt-4 flex flex-col gap-2 border-t border-sable pt-4 md:hidden">
            <Link href="/compte" className="rounded-bouton px-3 py-2 font-semibold hover:bg-sable">{traduire("Mon compte", lang)}</Link>
            <form action={seDeconnecter}>
              <button type="submit" className="w-full rounded-bouton border border-trait px-3 py-2 text-left font-semibold hover:bg-sable">{traduire("Se déconnecter", lang)}</button>
            </form>
          </div>
        </nav>
        <Mascotte className="mt-auto hidden w-32 self-end pt-4 md:block" />
      </aside>
      <main id="contenu" tabIndex={-1} className="apparition min-w-0 flex-1 p-3 pb-24 sm:p-4 sm:pb-24 focus:outline-none md:p-8 md:pb-8">
        {entete}
        {children}
      </main>
      <nav
        aria-label={traduire("Accès rapides", lang)}
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-sable bg-brun text-papier md:hidden print:hidden"
      >
        {barre.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={estActif(chemin, l) ? "page" : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${estActif(chemin, l) ? "bg-terracotta" : ""}`}
          >
            {l.icone && <Icone nom={l.icone} className="size-5" />}
            {l.label}
          </Link>
        ))}
        <button
          type="button"
          aria-expanded={ouvert}
          aria-controls="nav-principale"
          onClick={() => setOuvert((o) => !o)}
          className={`flex min-h-14 flex-1 flex-col items-center justify-center text-xs font-semibold ${ouvert ? "bg-terracotta" : ""}`}
        >
          <span aria-hidden className="text-lg leading-none">{ouvert ? "✕" : "☰"}</span>
          {traduire(ouvert ? "Fermer" : "Plus", lang)}
        </button>
      </nav>
    </div>
  );
}
