"use client";

import Link from "next/link";
import { useOptimistic } from "react";
import { Badge, Card, Envoyer, Icone } from "@/components/ui";
import type { Module } from "@/lib/modules";
import { installer, retirer } from "./actions";

/** Carte du store : l'état bascule dès le clic, sans attendre le serveur. */
export function Carte({ module: m, installe, gere }: { module: Module; installe: boolean; gere: boolean }) {
  const [actif, basculer] = useOptimistic(installe);

  async function envoyer(donnees: FormData) {
    basculer(!actif);
    await (actif ? retirer : installer)(donnees);
  }

  return (
    <Card
      ombre={actif}
      className={`flex h-full flex-col gap-3 transition-all duration-300 motion-reduce:transition-none ${actif ? "-translate-y-1" : ""}`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex size-12 shrink-0 items-center justify-center rounded-carte border border-trait transition-all duration-300 motion-reduce:transition-none ${actif ? "rotate-6 scale-110 bg-moutarde" : "bg-sable"}`}
        >
          <Icone nom={m.icone} className="size-6" />
        </span>
        <h3 className="min-w-0 flex-1 text-xl break-words">{m.nom}</h3>
        {actif && (
          <Badge ton="sauge" className="transition-all duration-300 starting:scale-50 starting:opacity-0">
            Installé
          </Badge>
        )}
      </div>
      <p className="flex-1">{m.description}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {actif ? (
          <Link href={m.routes[0]} className="font-semibold underline">
            Ouvrir
          </Link>
        ) : (
          <span />
        )}
        {gere && (
          <form action={envoyer}>
            <input type="hidden" name="module" value={m.id} />
            <Envoyer enCours={actif ? "Retrait…" : "Installation…"}>{actif ? "Retirer" : "Installer"}</Envoyer>
          </form>
        )}
      </div>
    </Card>
  );
}
