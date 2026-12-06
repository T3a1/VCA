"use client";

import { Icone } from "@/components/ui/Icone";

/** Ouvre la palette de recherche (écoutée par Palette). */
export function BoutonRecherche({ label = "Rechercher" }: { label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => window.dispatchEvent(new Event("palette:ouvrir"))}
      className="flex items-center gap-2 rounded-bouton border border-trait bg-papier px-3 py-2 font-semibold hover:bg-sable"
    >
      <Icone nom="recherche" className="size-4" />
      <span className="hidden md:inline">{label}</span>
      <kbd className="hidden rounded border border-trait px-1.5 text-xs sm:inline">Ctrl K</kbd>
    </button>
  );
}
