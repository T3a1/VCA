import { Alerte, Badge, Card, EtatVide, Envoyer, Input, Onglets, Titre } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { publierContact } from "./actions";
import { ONGLETS_PASSATION } from "../passation/onglets";
import { contexte, inactif } from "./commun";

export default async function PageAnciens({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, userId, role } = await contexte();
  const supabase = await createClient();
  const [membres, contacts] = await Promise.all([
    supabase.from("membres").select("user_id, poste, profiles(nom)").eq("asso_id", asso.id).eq("role", "ancien"),
    supabase.from("contacts_anciens").select("user_id, contact, message").eq("asso_id", asso.id),
  ]);
  const entete = (
    <>
      <Titre icone="fleche" sousTitre="Les sortants que le nouveau bureau peut encore contacter.">
        Anciens
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/anciens" label="Passation" />
    </>
  );
  if (inactif(contacts.error?.code))
    return (
      <>
        {entete}
        <EtatVide>Le module Anciens n&apos;est pas encore activé.</EtatVide>
      </>
    );
  if (membres.error || contacts.error) throw new Error(`anciens: ${(membres.error ?? contacts.error)!.message}`);
  const mien = contacts.data.find((c) => c.user_id === userId);

  return (
    <>
      {entete}
      <div className="flex max-w-3xl flex-col gap-4">
        {erreur && <Alerte ton="erreur">Enregistrement impossible : vérifie tes droits.</Alerte>}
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
              <p className="text-sm">Visible par les membres de l’asso. Laisse vide pour le retirer.</p>
              <Input id="contact" label="E-mail ou téléphone" name="contact" defaultValue={mien?.contact ?? ""} />
              <Input id="message" label="Message (disponibilités)" name="message" defaultValue={mien?.message ?? ""} />
              <div>
                <Envoyer>Enregistrer</Envoyer>
              </div>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
