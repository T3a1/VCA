"use client";

import { useEffect, useState } from "react";
import { Icone } from "@/components/ui/Icone";

/** Ouvre le panneau de notifications (écouté par Panneau) ; une petite pastille indique les non lues. */
export function BoutonNotifications({ label = "Notifications" }: { label?: string }) {
  const [non, setNon] = useState(0);
  useEffect(() => {
    const maj = (e: Event) => setNon((e as CustomEvent<number>).detail);
    window.addEventListener("notifications:compte", maj);
    return () => window.removeEventListener("notifications:compte", maj);
  }, []);
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("notifications:ouvrir"))}
      className="flex items-center gap-1 rounded-bouton px-2 py-2 font-semibold hover:bg-sable"
    >
      <Icone nom="cloche" />
      <span className="relative">
        <span className="sr-only sm:not-sr-only">{label}</span>
        {non > 0 && (
          <span
            role="status"
            aria-label={`${non} non lue${non > 1 ? "s" : ""}`}
            className="absolute -right-3 -top-2 flex size-4 items-center justify-center rounded-full bg-terracotta text-[10px] leading-none font-bold text-papier motion-safe:animate-[rebond_320ms_ease-out]"
          >
            {non > 9 ? "9+" : non}
          </span>
        )}
      </span>
    </button>
  );
}
