import Link from "next/link";
import { Alerte, Avatar, Badge, Envoyer, Input } from "@/components/ui";
import { seConnecter } from "@/lib/auth/actions";
import { CARTES_DEMO } from "./comptes-demo";
import { Coquille } from "./Coquille";
import { essayerLaDemo } from "./demo";

export const metadata = { title: "Connexion" };

const ERREURS: Record<string, string> = {
  identifiants: "Email ou mot de passe incorrect. Vérifie ta saisie ou demande un nouveau lien.",
  demo: "La démo n'est pas disponible pour le moment. Connecte-toi avec ton compte.",
  acces: "Ce compte n'a pas accès à cette page. Connecte-toi avec un autre compte.",
};

const lien = "font-semibold underline underline-offset-4 hover:text-terracotta";

export default async function Connexion({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <Coquille>
      <h1 className="text-3xl sm:text-4xl">
        <span className="surligne">Connexion</span>
      </h1>
      {erreur && ERREURS[erreur] && <Alerte ton="erreur">{ERREURS[erreur]}</Alerte>}

      <section aria-labelledby="demo" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h2 id="demo" className="text-xl">
            Essaie la démo
          </h2>
          <Badge ton="moutarde">Données fictives, sans mot de passe</Badge>
        </div>
        <form action={essayerLaDemo} className="grid gap-3 sm:grid-cols-2">
          {CARTES_DEMO.map((c) => (
            <button
              key={c.login}
              name="login"
              value={c.login}
              className="flex min-h-16 items-center gap-3 rounded-carte border border-trait bg-papier p-3 text-left transition hover:bg-sable hover:shadow-carte active:translate-x-px active:translate-y-px motion-reduce:transition-none sm:[&:last-of-type:nth-of-type(odd)]:col-span-2"
            >
              <Avatar nom={c.nom} className="size-11 text-base" />
              <span className="min-w-0">
                <span className="block font-semibold leading-tight">{c.titre}</span>
                <span className="block text-sm leading-snug">{c.detail}</span>
              </span>
            </button>
          ))}
        </form>
      </section>

      <form action={seConnecter} className="flex flex-col gap-3 border-t border-trait pt-5">
        <h2 className="text-xl">Ou connecte-toi</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input id="email" name="email" type="email" label="Email" required autoComplete="email" />
          <Input id="password" name="password" type="password" label="Mot de passe" required autoComplete="current-password" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Envoyer enCours="Connexion…">Se connecter</Envoyer>
          <Link href="/connexion/oubli" className={lien}>
            Mot de passe oublié ?
          </Link>
        </div>
      </form>

      <nav aria-label="Pour aller plus loin" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <Link href="/invitation" className={lien}>
          J&apos;ai reçu une invitation
        </Link>
        <Link href="/fonctionnalites" className={lien}>
          Découvrir les fonctionnalités
        </Link>
        <Link href="/confidentialite" className={lien}>
          Confidentialité et sécurité
        </Link>
      </nav>
    </Coquille>
  );
}
