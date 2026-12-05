import Link from "next/link";
import type { ReactNode } from "react";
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
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col bg-brun p-3 md:p-5 text-papier md:w-60 print:hidden">
        <Link href="/accueil" className="font-titre text-2xl font-bold uppercase text-moutarde">
          Passation
        </Link>
        <nav className="mt-4 flex flex-wrap gap-1 md:mt-8 md:flex-col">
          {liens.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-bouton px-3 py-2 text-sm font-semibold hover:bg-terracotta md:text-base"
            >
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
