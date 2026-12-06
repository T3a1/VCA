"use client";

import { Icone } from "@/components/ui/Icone";

/** Ouvre le panneau de notifications (écouté par Panneau). */
export function BoutonNotifications() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("notifications:ouvrir"))}
      className="flex items-center gap-1 rounded-bouton px-2 py-2 font-semibold hover:bg-sable"
    >
      <Icone nom="cloche" />
      <span className="sr-only sm:not-sr-only">Notifications</span>
    </button>
  );
}
