import type { ReactNode } from "react";

/** Titre de page avec surlignage moutarde et zone d'actions à droite. */
export function Titre({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl sm:text-4xl">
        <span className="surligne">{children}</span>
      </h1>
      {actions}
    </div>
  );
}
