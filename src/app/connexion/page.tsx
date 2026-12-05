import Link from "next/link";
import { seConnecter } from "@/lib/auth/actions";
import { COMPTES_DEMO } from "./comptes-demo";
import { essayerLaDemo } from "./demo";

const ERREURS: Record<string, string> = {
  identifiants: "Email ou mot de passe incorrect.",
  demo: "La démo n'est pas disponible pour le moment.",
  acces: "Ce compte n'a pas accès à cette page.",
};

const champ = "rounded-bouton border-2 border-brun bg-white px-3 py-2";

export default async function Connexion({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <h1 className="text-4xl">
        <span className="surligne">Connexion</span>
      </h1>
      <form action={seConnecter} className="flex flex-col gap-4 rounded-carte border-2 border-brun bg-papier p-6 shadow-carte">
        <label className="flex flex-col gap-1">
          Email
          <input name="email" type="email" required autoComplete="email" className={champ} />
        </label>
        <label className="flex flex-col gap-1">
          Mot de passe
          <input name="password" type="password" required autoComplete="current-password" className={champ} />
        </label>
        {erreur && ERREURS[erreur] && (
          <p role="alert" className="text-terracotta">
            {ERREURS[erreur]}
          </p>
        )}
        <button className="rounded-bouton border-2 border-brun bg-terracotta px-4 py-2 font-semibold text-papier">
          Se connecter
        </button>
      </form>
      <section className="flex flex-col gap-3 rounded-carte border-2 border-brun bg-moutarde p-6 shadow-carte">
        <h2 className="text-2xl">Essayer la démo</h2>
        <p className="text-sm">Choisissez un rôle, sans mot de passe à saisir.</p>
        <form action={essayerLaDemo} className="flex flex-col gap-2">
          {COMPTES_DEMO.map((c) => (
            <button
              key={c.login}
              name="login"
              value={c.login}
              className="rounded-bouton border-2 border-brun bg-papier px-4 py-2 text-left hover:bg-sable"
            >
              <span className="font-semibold">{c.titre}</span>
              <span className="block text-sm">{c.detail}</span>
            </button>
          ))}
        </form>
      </section>
      <Link href="/connexion/oubli" className="font-semibold underline">
        Mot de passe oublié ?
      </Link>
      <Link href="/invitation" className="font-semibold underline">
        J’ai reçu une invitation
      </Link>
    </main>
  );
}
