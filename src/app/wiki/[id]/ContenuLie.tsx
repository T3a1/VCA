import Link from "next/link";
import type { ReactNode } from "react";

export type FicheLiee = { id: string; titre: string };

const echapper = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Contenu d'une fiche où chaque titre d'une autre fiche de l'asso devient un lien (le plus long d'abord, une fois par fiche). */
export function ContenuLie({ contenu, fiches }: { contenu: string; fiches: FicheLiee[] }) {
  const candidates = fiches.filter((f) => f.titre.trim().length >= 4).sort((a, b) => b.titre.length - a.titre.length);
  if (candidates.length === 0) return <>{contenu}</>;
  const motif = new RegExp(`(${candidates.map((f) => echapper(f.titre.trim())).join("|")})`, "gi");
  const parTitre = new Map(candidates.map((f) => [f.titre.trim().toLowerCase(), f]));
  const deja = new Set<string>();
  const morceaux: ReactNode[] = [];
  contenu.split(motif).forEach((part, i) => {
    const fiche = parTitre.get(part.toLowerCase());
    if (fiche && !deja.has(fiche.id)) {
      deja.add(fiche.id);
      morceaux.push(
        <Link key={i} href={`/wiki/${fiche.id}`} className="font-semibold underline decoration-moutarde decoration-2">
          {part}
        </Link>,
      );
    } else morceaux.push(part);
  });
  return <>{morceaux}</>;
}
