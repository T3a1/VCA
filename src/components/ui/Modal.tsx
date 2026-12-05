"use client";

import { useEffect, type ReactNode } from "react";
import { Card } from "./Card";

export function Modal({
  ouvert,
  onFermer,
  titre,
  children,
}: {
  ouvert: boolean;
  onFermer: () => void;
  titre: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [ouvert, onFermer]);

  if (!ouvert) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brun/60 p-4"
      onClick={onFermer}
    >
      <Card
        ombre
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        className="w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-2xl">{titre}</h2>
        {children}
      </Card>
    </div>
  );
}
