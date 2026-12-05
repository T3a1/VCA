import { EtatVide, Badge, Card, Envoyer, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { publierContact } from "./actions";
import { contexte, inactif } from "./commun";

export default async function PageAnciens({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, userId, role } = await contexte();
  const supabase = await createClient();
  const [membres, contacts] = await Promise.all([
    supabase.from("membres").select("user_id, poste, profiles(nom)").eq("asso_id", asso.id).eq("role", "ancien"),
    supabase.from("contacts_anciens").select("user_id, contact, message").eq("asso_id", asso.id),
  ]);
  if (inactif(contacts.error?.code)) return <Card>Module Anciens pas encore activé.</Card>;
  if (membres.error || contacts.error) throw new Error(`anciens: ${(membres.error ?? contacts.error)!.message}`);
  const mien = contacts.data.find((c) => c.user_id === userId);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Anciens</span> — {asso.nom}
      </h1>
      {erreur && <p role="alert" className="font-semibold text-terracotta">Enregistrement impossible : vérifiez vos droits.</p>}
      {membres.data.length === 0 && <EtatVide>Aucun ancien enregistré.</EtatVide>}
      {membres.data.map((m) => {
        const c = contacts.data.find((x) => x.user_id === m.user_id);
        const mail = c && /^[^\s@?&]+@[^\s@?&]+$/.test(c.contact);
        return (
          <Card key={m.user_id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl">{(m.profiles as unknown as { nom: string } | null)?.nom}</h2>
              {m.poste && <Badge>{m.poste.replaceAll("_", " ")}</Badge>}
            </div>
            {c?.message && <p className="text-sm">{c.message}</p>}
            {!c && <p className="text-sm">N’a pas encore publié de contact.</p>}
            {c && mail && (
              <a className="font-semibold underline" href={`mailto:${c.contact}?subject=${encodeURIComponent(`Question sur ${asso.nom}`)}`}>
                Contacter le sortant
              </a>
            )}
            {c && !mail && <p>Contact : {c.contact}</p>}
          </Card>
        );
      })}
      {(role === "ancien" || role === "bureau") && (
        <Card>
          <form action={publierContact} className="flex flex-col gap-3">
            <h2 className="text-2xl">Mon contact pour la relève</h2>
            <p className="text-sm">Visible par les membres de l’asso. Laissez vide pour le retirer.</p>
            <Input id="contact" label="E-mail ou téléphone" name="contact" defaultValue={mien?.contact ?? ""} />
            <Input id="message" label="Message (disponibilités)" name="message" defaultValue={mien?.message ?? ""} />
            <div>
              <Envoyer>Enregistrer</Envoyer>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
