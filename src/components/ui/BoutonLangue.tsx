"use client";

import { useRouter } from "next/navigation";
import { COOKIE_LANGUE, type Lang } from "@/i18n";

/** Bascule français / anglais ; le choix est un cookie lu côté serveur. */
export function BoutonLangue({ lang, className = "" }: { lang: Lang; className?: string }) {
  const routeur = useRouter();
  const suite: Lang = lang === "en" ? "fr" : "en";
  return (
    <button
      type="button"
      lang={suite}
      aria-label={suite === "en" ? "Switch to English" : "Passer en français"}
      onClick={() => {
        document.cookie = `${COOKIE_LANGUE}=${suite}; path=/; max-age=31536000; samesite=lax`;
        routeur.refresh();
      }}
      className={`rounded-bouton border border-trait px-3 py-1 text-sm font-semibold transition hover:bg-sable motion-safe:active:scale-95 ${className}`}
    >
      {suite === "en" ? "English" : "Français"}
    </button>
  );
}
