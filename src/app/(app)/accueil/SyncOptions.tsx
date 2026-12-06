"use client";

import { useEffect } from "react";
import { CLE_OPTIONS, lireOptions } from "@/lib/options";
import { appliquerOptions } from "@/lib/options-dom";

/** Sur un appareil sans choix enregistré, reprend les options du profil. */
export function SyncOptions({ serveur }: { serveur: string | null }) {
  useEffect(() => {
    if (!serveur) return;
    try {
      if (localStorage.getItem(CLE_OPTIONS)) return;
    } catch {
      return;
    }
    appliquerOptions(lireOptions(serveur));
  }, [serveur]);
  return null;
}
