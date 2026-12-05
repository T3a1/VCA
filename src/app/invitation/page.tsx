import Link from "next/link";
import { Button, Card, Input } from "@/components/ui";
import { accepterInvitation } from "./actions";

export const metadata = { title: "Rejoindre une asso — Passation" };

export default async function Invitation({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-10">
      <h1 className="text-4xl">
        <span className="surligne">Rejoindre une asso</span>
      </h1>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Le bureau t’a invité·e et t’a transmis un mot de passe provisoire.</li>
        <li>Saisis ton email et ce mot de passe ci-dessous.</li>
        <li>Choisis ensuite ton propre mot de passe depuis ton compte.</li>
      </ol>
      <Card>
        <form action={accepterInvitation} className="flex flex-col gap-4">
          <Input id="email" name="email" type="email" label="Email de l'invitation" required autoComplete="email" />
          <Input id="provisoire" name="provisoire" type="password" label="Mot de passe provisoire" required autoComplete="current-password" />
          {erreur && (
            <p role="alert" className="text-terracotta">
              Email ou mot de passe provisoire incorrect. Demande au bureau de te renvoyer l’invitation.
            </p>
          )}
          <Button type="submit">Rejoindre l’asso</Button>
        </form>
      </Card>
      <p className="text-sm">
        Déjà un compte ? <Link href="/connexion" className="font-semibold underline">Se connecter</Link>
      </p>
    </main>
  );
}
