import type { ReactNode } from "react";

type Ton = "succes" | "erreur" | "info";

const tons: Record<Ton, { classe: string; icone: string }> = {
  succes: { classe: "bg-sauge text-papier", icone: "✓" },
  erreur: { classe: "bg-terracotta text-papier", icone: "!" },
  info: { classe: "bg-moutarde text-brun", icone: "i" },
};

/** Message de retour homogène : annoncé par les lecteurs d'écran (alert pour une erreur, status sinon). */
export function Alerte({ ton = "info", children, className = "" }: { ton?: Ton; children: ReactNode; className?: string }) {
  const { classe, icone } = tons[ton];
  return (
    <div
      role={ton === "erreur" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-bouton border border-trait px-3 py-2 font-semibold ${classe} ${className}`}
    >
      <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border border-current text-sm">
        {icone}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
