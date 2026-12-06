import type { Metadata } from "next";
import { Mascotte } from "@/components/ui/Mascotte";
import { Reessayer } from "./Reessayer";

export const metadata: Metadata = { title: "Hors ligne" };

// Page statique : le service worker la met en cache et la sert quand le réseau manque.
export const dynamic = "force-static";

export default function HorsLigne() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-5 p-6 text-center">
      <Mascotte className="w-40" />
      <h1 className="text-4xl">Pas de connexion</h1>
      <p>
        AssoHUB a besoin d&apos;internet pour afficher les documents et les réponses de l&apos;assistant. Rien n&apos;est perdu :
        tout est enregistré côté serveur.
      </p>
      <Reessayer />
    </main>
  );
}
