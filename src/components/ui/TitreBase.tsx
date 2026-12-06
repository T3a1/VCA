import type { ReactNode } from "react";
import { Icone, type NomIcone } from "./Icone";

/** En-tête de page : titre surligné, icône et sous-titre facultatifs, actions à droite. */
export function TitreBase({
  children,
  actions,
  icone,
  sousTitre,
}: {
  children: ReactNode;
  actions?: ReactNode;
  icone?: NomIcone;
  sousTitre?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {icone && (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-carte border border-trait bg-moutarde shadow-carte">
            <Icone nom={icone} className="size-6" />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-3xl break-words sm:text-4xl">
            <span className="surligne">{children}</span>
          </h1>
          {sousTitre && <p className="mt-1">{sousTitre}</p>}
        </div>
      </div>
      {actions}
    </header>
  );
}
