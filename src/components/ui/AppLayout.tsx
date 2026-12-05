"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Mascotte } from "./Mascotte";

export type LienNav = { href: string; label: string };

export function AppLayout({
  liens,
  entete,
  children,
}: {
  liens: LienNav[];
  entete?: ReactNode;
  children: ReactNode;
}) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col bg-brun p-3 text-papier md:w-60 md:p-5 print:hidden">
        <div className="flex items-center justify-between">
          <Link href="/accueil" className="font-titre text-2xl font-bold uppercase text-moutarde">
            Passation
          </Link>
          <button
            type="button"
            aria-expanded={ouvert}
            aria-controls="nav-principale"
            onClick={() => setOuvert((o) => !o)}
            className="rounded-bouton border border-papier px-3 py-1 text-sm font-semibold md:hidden"
          >
            {ouvert ? "Fermer" : "Menu"}
          </button>
        </div>
        <nav
          id="nav-principale"
          className={`mt-4 flex-col gap-1 md:mt-8 md:flex ${ouvert ? "flex" : "hidden"}`}
          onClick={() => setOuvert(false)}
        >
          {liens.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-bouton px-3 py-2 font-semibold hover:bg-terracotta">
              {l.label}
            </Link>
          ))}
        </nav>
        <Mascotte className="mt-auto hidden w-32 self-end md:block" />
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        {entete}
        {children}
      </main>
    </div>
  );
}
