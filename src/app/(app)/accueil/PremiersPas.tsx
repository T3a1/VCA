"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Progression } from "@/components/ui";
import { COOKIE_MASQUE, COOKIE_VUES, type Etape } from "@/lib/accueil/premiers-pas";

const an = 60 * 60 * 24 * 365;

function poser(nom: string, valeur: string) {
  document.cookie = `${nom}=${valeur}; path=/; max-age=${an}; samesite=lax`;
}

export function PremiersPas({ etapes, faites, vues }: { etapes: Etape[]; faites: number; vues: string[] }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(true);

  const visiter = (cle: string) => {
    if (cle === "wiki" || cle === "calendrier") poser(COOKIE_VUES, [...new Set([...vues, cle])].join(","));
  };
  const masquer = () => {
    poser(COOKIE_MASQUE, "1");
    router.refresh();
  };

  return (
    <Card ombre className="mb-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="min-w-0 flex-1 text-2xl">Premiers pas</h2>
        <span className="text-sm font-semibold">
          {faites} sur {etapes.length}
        </span>
        <Button type="button" variant="secondaire" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}>
          {ouvert ? "Replier" : "Déplier"}
        </Button>
      </div>
      <Progression valeur={faites} max={etapes.length} label="Étapes faites" />
      {ouvert && (
        <>
          <ul className="flex flex-col">
            {etapes.map((e) => (
              <li key={e.cle} className="flex min-h-11 items-center gap-3 border-b border-sable py-2 last:border-b-0">
                <span aria-hidden>{e.faite ? "✓" : "○"}</span>
                <Link
                  href={e.href}
                  onClick={() => visiter(e.cle)}
                  className={`min-w-0 flex-1 font-semibold hover:underline ${e.faite ? "line-through opacity-70" : ""}`}
                >
                  {e.titre}
                </Link>
                {e.faite && <span className="text-sm">Fait</span>}
              </li>
            ))}
          </ul>
          <div>
            <Button type="button" variant="secondaire" onClick={masquer}>
              Masquer
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
