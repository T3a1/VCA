"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Card, Envoyer, Icone, Titre } from "@/components/ui";
import type { NomIcone } from "@/components/ui/Icone";
import { installer } from "@/app/(app)/modules/actions";

export type ModuleBloque = { id: string; nom: string; description: string; icone: NomIcone; routes: string[] };

/** Remplace la page d'un module non installé par une invitation à l'activer (le bureau seulement). */
export function GardeModule({ bloques, gere, children }: { bloques: ModuleBloque[]; gere: boolean; children: ReactNode }) {
  const chemin = usePathname();
  const m = bloques.find((b) => b.routes.some((r) => chemin === r || chemin.startsWith(`${r}/`)));
  if (!m) return children;
  return (
    <div className="flex flex-col gap-4">
      <Titre icone={m.icone} sousTitre="Ce module n'est pas installé pour cette association.">
        {m.nom}
      </Titre>
      <Card ombre className="flex max-w-xl flex-col gap-3">
        <p>{m.description}</p>
        {gere ? (
          <form action={installer}>
            <input type="hidden" name="module" value={m.id} />
            <Envoyer enCours="Installation…">Installer {m.nom}</Envoyer>
          </form>
        ) : (
          <p className="font-semibold">Demande au bureau de l&apos;installer.</p>
        )}
        <Link href="/modules" className="font-semibold underline">
          Voir tous les modules
        </Link>
      </Card>
    </div>
  );
}
