import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Alerte, Card, Confirmer, Envoyer, Input, Titre } from "@/components/ui";
import { changerMotDePasse, changerNom, supprimerMonCompte } from "@/lib/auth/compte";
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
  "suppr-demo": { texte: "Ce compte de démonstration ne peut pas être supprimé.", erreur: true },
  "suppr-email": { texte: "L'e-mail saisi ne correspond pas à ton compte : rien n'a été supprimé.", erreur: true },
  "suppr-admin": { texte: "Tu es le seul admin d'un espace : passe la main à quelqu'un d'autre avant de supprimer ton compte.", erreur: true },
  "suppr-echec": { texte: "La suppression a échoué. Réessaie plus tard.", erreur: true },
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
    <>
      <Titre icone="personnes" sousTitre={user.email}>
        Mon compte
      </Titre>
      {message && (
        <Alerte ton={message.erreur ? "erreur" : "succes"} className="mb-4 max-w-md">
          {message.texte}
        </Alerte>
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
        <Card>
          <h2 className="mb-3 text-2xl">Mes données</h2>
          <p className="mb-3">Télécharge tout ce que l&apos;application garde sur toi (profil, appartenances, tâches, conversations) au format JSON.</p>
          <a
            href="/api/compte/export"
            className="inline-flex min-h-10 items-center rounded-bouton border border-trait bg-papier px-4 py-2 font-semibold hover:bg-sable"
          >
            Exporter mes données
          </a>
        </Card>
        <Card>
          <h2 className="mb-3 text-2xl">Supprimer mon compte</h2>
          <p className="mb-3">
            Ton compte et tes données personnelles sont effacés définitivement. Les documents et fiches de l&apos;association restent à l&apos;asso.
          </p>
          <form action={supprimerMonCompte} className="flex flex-col gap-3">
            <Input id="email" name="email" type="email" label="Saisis ton e-mail pour confirmer" required autoComplete="off" />
            <div>
              <Confirmer
                question="Supprimer définitivement ton compte ? Cette action est irréversible."
                titre="Supprimer mon compte"
                confirmation="Supprimer"
              >
                Supprimer mon compte
              </Confirmer>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
