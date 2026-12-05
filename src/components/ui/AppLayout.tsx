import Link from "next/link";
import type { ReactNode } from "react";
import { Mascotte } from "./Mascotte";

export type LienNav = { href: string; label: string };

export function AppLayout({
  liens,
  children,
}: {
  liens: LienNav[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col bg-brun p-5 text-papier">
        <Link href="/" className="font-titre text-2xl font-bold uppercase text-moutarde">
          Passation
        </Link>
        <nav className="mt-8 flex flex-col gap-1">
          {liens.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-bouton px-3 py-2 font-semibold hover:bg-terracotta"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Mascotte className="mt-auto w-32 self-end" />
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
