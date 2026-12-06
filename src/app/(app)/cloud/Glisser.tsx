"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { deplacerDocument } from "./actions";

/** Élément de liste que le bureau peut glisser vers un dossier ; sans droit, simple <li>. */
export function DocGlissable({ id, actif, children }: { id: string; actif: boolean; children: ReactNode }) {
  const [enCours, setEnCours] = useState(false);
  return (
    <li
      draggable={actif}
      onDragStart={(e) => {
        e.dataTransfer.setData("application/x-document", id);
        e.dataTransfer.effectAllowed = "move";
        setEnCours(true);
      }}
      onDragEnd={() => setEnCours(false)}
      className={`transition ${actif ? "cursor-grab" : ""} ${enCours ? "scale-95 opacity-40" : ""}`}
    >
      {children}
    </li>
  );
}

/** Lien de dossier qui reçoit un document déposé ; le déplacement passe par la même action que le bouton « Déplacer ». */
export function DossierCible({ assoId, dossierId, href, actif, accepte, children }: { assoId: string; dossierId: string; href: string; actif: boolean; accepte: boolean; children: ReactNode }) {
  const routeur = useRouter();
  const [survol, setSurvol] = useState(false);
  const [refus, setRefus] = useState<string | null>(null);
  return (
    <>
      <Link
        href={href}
        onDragOver={(e) => {
          if (!accepte || !e.dataTransfer.types.includes("application/x-document")) return;
          e.preventDefault();
          setSurvol(true);
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setSurvol(false);
          const doc = e.dataTransfer.getData("application/x-document");
          if (!doc) return;
          const f = new FormData();
          f.set("asso", assoId);
          f.set("document", doc);
          f.set("dossier", dossierId);
          const erreur = await deplacerDocument(f).catch(() => "Connexion interrompue.");
          setRefus(erreur);
          if (!erreur) routeur.refresh();
        }}
        className={`rounded-bouton border px-3 py-2 font-semibold transition duration-150 ${
          survol ? "scale-105 border-terracotta bg-moutarde/60" : actif ? "border-trait bg-moutarde" : "border-trait bg-papier hover:bg-sable"
        }`}
      >
        {children}
      </Link>
      {refus && <p role="alert" className="text-sm text-terracotta">{refus}</p>}
    </>
  );
}
