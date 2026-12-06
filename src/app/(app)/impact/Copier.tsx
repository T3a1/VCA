"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function Copier({ texte }: { texte: string }) {
  const [etat, setEtat] = useState<"" | "ok" | "echec">("");
  async function copier() {
    try {
      await navigator.clipboard.writeText(texte);
      setEtat("ok");
    } catch {
      setEtat("echec");
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <Button type="button" onClick={copier} className="self-start">
        Copier un résumé pour un dossier de subvention
      </Button>
      <p role="status" className="text-sm">
        {etat === "ok" && "Résumé copié : tu peux le coller dans ton dossier."}
        {etat === "echec" && "Copie impossible : sélectionne le texte ci-dessous et copie-le à la main."}
      </p>
      <pre className="whitespace-pre-wrap rounded-carte border border-trait bg-papier p-3 text-sm">{texte}</pre>
    </div>
  );
}
