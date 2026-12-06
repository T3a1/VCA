"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Menu d'actions d'un document ; se ferme au clic extérieur et avec Échap. */
export function MenuActions({ label, children }: { label: string; children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const fermer = (e: Event) => {
      const m = menu.current;
      // Tant que la fenêtre « Gérer » est ouverte, c'est elle qui gère Échap et les clics.
      if (!m?.open || m.querySelector('[role="dialog"]')) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !m.contains(e.target as Node)) m.open = false;
    };
    document.addEventListener("click", fermer);
    document.addEventListener("keydown", fermer);
    return () => {
      document.removeEventListener("click", fermer);
      document.removeEventListener("keydown", fermer);
    };
  }, []);

  return (
    <details ref={menu} className="relative shrink-0">
      <summary
        aria-label={label}
        className="flex size-10 cursor-pointer list-none items-center justify-center rounded-bouton border border-trait bg-papier font-semibold hover:bg-sable [&::-webkit-details-marker]:hidden"
      >
        ⋯
      </summary>
      <div className="absolute right-0 z-30 mt-1 flex w-48 flex-col gap-2 rounded-carte border border-trait bg-papier p-3 shadow-carte">
        {children}
      </div>
    </details>
  );
}
