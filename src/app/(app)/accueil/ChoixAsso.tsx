"use client";

import type { ReactNode } from "react";

/** Liste des associations : le changement s'applique dès la sélection (le bouton ne sert plus que sans JavaScript). */
export function ChoixAsso({ id, activeId, children }: { id: string; activeId: string; children: ReactNode }) {
  return (
    <select
      id={id}
      name="asso"
      defaultValue={activeId}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="min-w-0 max-w-full rounded-bouton border border-trait bg-papier px-2 py-2 md:px-3"
    >
      {children}
    </select>
  );
}
