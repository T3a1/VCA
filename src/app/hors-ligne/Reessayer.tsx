"use client";

import { useEffect } from "react";

/** Recharge dès que le réseau revient, ou sur clic. */
export function Reessayer() {
  useEffect(() => {
    const retour = () => location.reload();
    window.addEventListener("online", retour);
    return () => window.removeEventListener("online", retour);
  }, []);
  return (
    <button
      type="button"
      onClick={() => location.reload()}
      className="rounded-bouton border border-trait bg-moutarde px-4 py-2 font-semibold"
    >
      Réessayer
    </button>
  );
}
