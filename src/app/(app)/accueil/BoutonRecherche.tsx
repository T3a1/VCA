"use client";

import { Icone } from "@/components/ui/Icone";

/** Ouvre la palette de recherche (écoutée par Palette). */
export function BoutonRecherche() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("palette:ouvrir"))}
      className="flex items-center gap-2 rounded-bouton border border-brun bg-papier px-3 py-2 font-semibold hover:bg-sable"
    >
      <Icone nom="recherche" className="size-4" />
      Rechercher
      <kbd className="hidden rounded border border-brun px-1.5 text-xs sm:inline">Ctrl K</kbd>
    </button>
  );
}
