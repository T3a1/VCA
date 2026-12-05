import Link from "next/link";
import { Card, Envoyer, Input } from "@/components/ui";
import { demanderReinitialisation } from "@/lib/auth/compte";

const MESSAGES: Record<string, string> = {
  envoye: "Si un compte existe avec cet email, un lien vient d'être envoyé. Ouvre-le dans ce navigateur.",
  limite: "Trop de demandes pour le moment. Réessaie dans une heure.",
  expire: "Ce lien n'est plus valable. Demandes-en un nouveau.",
};

export default async function Oubli({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  const { etat } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <h1 className="text-4xl">Mot de passe oublié</h1>
      <Card ombre>
        <form action={demanderReinitialisation} className="flex flex-col gap-4">
          <Input id="email" name="email" type="email" label="Email" required autoComplete="email" />
          {etat && MESSAGES[etat] && <p role="status">{MESSAGES[etat]}</p>}
          <Envoyer enCours="Envoi…">Recevoir un lien</Envoyer>
        </form>
      </Card>
      <Link href="/connexion" className="font-semibold underline">
        ← Retour à la connexion
      </Link>
    </main>
  );
}
