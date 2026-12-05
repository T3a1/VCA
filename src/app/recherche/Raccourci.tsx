"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Ctrl+K (ou ⌘K) ouvre la recherche, ou redonne le focus au champ si on y est déjà. */
export function Raccourci() {
  const router = useRouter();
  useEffect(() => {
    const ouvrir = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      const champ = document.querySelector<HTMLInputElement>("#recherche-globale");
      if (champ) champ.select();
      else router.push("/recherche");
    };
    window.addEventListener("keydown", ouvrir);
    return () => window.removeEventListener("keydown", ouvrir);
  }, [router]);
  return null;
}
