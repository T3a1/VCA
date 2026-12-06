import Link from "next/link";
import { Badge, Mascotte } from "@/components/ui";

export default function PageIntrouvable() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-5 px-6 text-center">
      <Mascotte className="w-40" />
      <Badge ton="moutarde">Erreur 404</Badge>
      <h1 className="text-4xl">
        Page <span className="surligne">introuvable</span>
      </h1>
      <p>Cette page n&apos;existe pas ou a changé d&apos;adresse.</p>
      <Link
        href="/"
        className="rounded-bouton border border-trait bg-terracotta px-5 py-3 font-semibold text-papier shadow-carte hover:brightness-110"
      >
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
