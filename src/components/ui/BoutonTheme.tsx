"use client";

import { useEffect, useState } from "react";
import { traduire, type Lang } from "@/i18n";

/** Bascule clair / sombre ; le choix est gardé dans le navigateur. */
export function BoutonTheme({ className = "", lang = "fr" }: { className?: string; lang?: Lang }) {
  const [sombre, setSombre] = useState(false);
  useEffect(() => setSombre(document.documentElement.dataset.theme === "sombre"), []);
  function basculer() {
    const suite = !sombre;
    setSombre(suite);
    if (suite) document.documentElement.dataset.theme = "sombre";
    else delete document.documentElement.dataset.theme;
    try {
      localStorage.setItem("theme", suite ? "sombre" : "clair");
    } catch {
      /* stockage indisponible : le choix vaut pour cette page seulement */
    }
  }
  return (
    <button
      type="button"
      aria-pressed={sombre}
      onClick={basculer}
      className={`rounded-bouton border border-trait px-3 py-1 text-sm font-semibold transition hover:bg-sable motion-safe:active:scale-95 ${className}`}
    >
      {traduire(sombre ? "Mode clair" : "Mode sombre", lang)}
    </button>
  );
}
