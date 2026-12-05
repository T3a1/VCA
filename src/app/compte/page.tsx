import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Cadre } from "@/app/accueil/Cadre";
import { Card, Envoyer, Input } from "@/components/ui";
import { changerMotDePasse, changerNom } from "@/lib/auth/compte";
import { createClient } from "@/lib/supabase/server";

const MESSAGES: Record<string, { texte: string; erreur?: boolean }> = {
  nom: { texte: "Nom enregistré." },
  "mot-de-passe": { texte: "Mot de passe changé." },
  invitation: { texte: "Bienvenue ! Remplace ton mot de passe provisoire par le tien." },
  recuperation: { texte: "Choisis ton nouveau mot de passe." },
  "nom-vide": { texte: "Le nom ne peut pas être vide.", erreur: true },
  court: { texte: "Le nouveau mot de passe doit faire au moins 8 caractères.", erreur: true },
  different: { texte: "Les deux saisies du nouveau mot de passe sont différentes.", erreur: true },
  actuel: { texte: "Le mot de passe actuel est incorrect.", erreur: true },
  echec: { texte: "L'enregistrement a échoué. Choisis un autre mot de passe ou réessaie.", erreur: true },
};

export default async function Compte({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  const { etat } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const { data: profil } = await supabase.from("profiles").select("nom").eq("id", user.id).maybeSingle();
  const recuperation = (await cookies()).get("recuperation")?.value === user.id;
  const message = etat ? MESSAGES[etat] : undefined;

  return (
    <Cadre>
      <h1 className="mb-2 text-4xl">Mon compte</h1>
      <p className="mb-6">{user.email}</p>
      {message && (
        <p role={message.erreur ? "alert" : "status"} className={`mb-4 ${message.erreur ? "text-terracotta" : ""}`}>
          {message.texte}
        </p>
      )}
      <div className="flex max-w-md flex-col gap-4">
        <Card>
          <h2 className="mb-3 text-2xl">Profil</h2>
          <form action={changerNom} className="flex flex-col gap-3">
            <Input id="nom" name="nom" label="Nom affiché" defaultValue={profil?.nom ?? ""} maxLength={80} required />
            <div>
              <Envoyer>Enregistrer</Envoyer>
            </div>
          </form>
        </Card>
        <Card>
          <h2 className="mb-3 text-2xl">Mot de passe</h2>
          <form action={changerMotDePasse} className="flex flex-col gap-3">
            {!recuperation && (
              <Input id="actuel" name="actuel" type="password" label="Mot de passe actuel" required autoComplete="current-password" />
            )}
            <Input id="nouveau" name="nouveau" type="password" label="Nouveau mot de passe" minLength={8} required autoComplete="new-password" />
            <Input id="confirmation" name="confirmation" type="password" label="Confirmation" required autoComplete="new-password" />
            <div>
              <Envoyer>Changer le mot de passe</Envoyer>
            </div>
          </form>
        </Card>
      </div>
    </Cadre>
  );
}
