"use client";

import Link from "next/link";
import { Button, Mascotte } from "@/components/ui";

export default function Erreur({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-5 px-6 text-center">
      <Mascotte className="w-40" />
      <h1 className="text-4xl">
        Une erreur est <span className="surligne">survenue</span>
      </h1>
      <p>La page n&apos;a pas pu s&apos;afficher. Réessaie dans un instant.</p>
      {error.digest && (
        <p className="text-sm">
          Référence à transmettre : <code className="font-semibold select-all">{error.digest}</code>
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button onClick={reset}>Réessayer</Button>
        <Link href="/" className="rounded-bouton border border-trait bg-papier px-4 py-2 font-semibold hover:bg-sable">
          Retour à l&apos;accueil
        </Link>
      </div>
    </main>
  );
}
