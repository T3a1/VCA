import Link from "next/link";
import { Badge, Card, Confirmer, EtatVide, Envoyer, Input, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { ajouterContact, retirerContact, validerContact } from "./actions";
import { Chercher } from "./Chercher";

type Contact = { id: string; nom: string; fonction: string | null; email: string | null; telephone: string | null; document_id: string | null; statut: string };

const LIEN = "rounded-bouton border border-trait px-3 py-1.5 text-sm font-semibold hover:bg-sable";

function Fiche({ c, assoId, bureau }: { c: Contact; assoId: string; bureau: boolean }) {
  const tel = c.telephone?.replace(/[^\d+]/g, "");
  return (
    <Card ombre={c.statut === "valide"} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 flex-1 break-words text-xl">{c.nom}</h3>
        {c.statut === "propose" && <Badge ton="moutarde">À valider</Badge>}
      </div>
      {c.fonction && <p>{c.fonction}</p>}
      <div className="flex flex-wrap gap-2">
        {tel && <a href={`tel:${tel}`} className={LIEN}>Appeler {c.telephone}</a>}
        {c.email && <a href={`mailto:${c.email}`} className={LIEN}>Écrire</a>}
        {c.document_id && <Link href={`/cloud?doc=${c.document_id}`} className="text-sm font-semibold text-terracotta underline">Document source</Link>}
      </div>
      {bureau && (
        <div className="flex flex-wrap gap-2">
          {c.statut === "propose" && (
            <form action={validerContact}>
              <input type="hidden" name="asso" value={assoId} />
              <input type="hidden" name="contact" value={c.id} />
              <Envoyer enCours="Validation…">Valider</Envoyer>
            </form>
          )}
          <form action={retirerContact}>
            <input type="hidden" name="asso" value={assoId} />
            <input type="hidden" name="contact" value={c.id} />
            <Confirmer question={`Retirer ${c.nom} des contacts ?`} titre="Retirer le contact" confirmation="Retirer">
              {c.statut === "propose" ? "Rejeter" : "Retirer"}
            </Confirmer>
          </form>
        </div>
      )}
    </Card>
  );
}

export default async function Contacts() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const bureau = m.role === "bureau";
  const { data, error } = m.assoId
    ? await (await createClient())
        .from("contacts_cles")
        .select("id, nom, fonction, email, telephone, document_id, statut")
        .eq("asso_id", m.assoId)
        .order("nom")
    : { data: [], error: null };
  const contacts = (data ?? []) as Contact[];
  const valides = contacts.filter((c) => c.statut === "valide");
  const propose = contacts.filter((c) => c.statut === "propose");

  return (
    <div className="flex flex-col gap-6">
      <Titre icone="poignee" sousTitre="Les personnes et organismes à connaître, joignables en un clic.">
        Contacts clés
      </Titre>
      {error && <EtatVide>Les contacts ne sont pas encore disponibles : la mise à jour de la base reste à appliquer.</EtatVide>}
      {bureau && m.assoId && !error && <Chercher assoId={m.assoId} />}
      {bureau && propose.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-2xl">Proposés par l&apos;assistant</h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {propose.map((c) => (
              <li key={c.id}><Fiche c={c} assoId={m.assoId!} bureau /></li>
            ))}
          </ul>
        </section>
      )}
      {!error && valides.length === 0 && <EtatVide>Aucun contact validé pour l&apos;instant.</EtatVide>}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {valides.map((c) => (
          <li key={c.id}><Fiche c={c} assoId={m.assoId!} bureau={bureau} /></li>
        ))}
      </ul>
      {bureau && m.assoId && !error && (
        <Card className="max-w-xl">
          <h2 className="mb-3 text-2xl">Ajouter un contact</h2>
          <form action={ajouterContact} className="flex flex-col gap-3">
            <input type="hidden" name="asso" value={m.assoId} />
            <Input id="c-nom" name="nom" label="Nom ou organisme" maxLength={120} required />
            <Input id="c-fonction" name="fonction" label="Rôle (ex. traiteur du gala)" maxLength={160} />
            <Input id="c-email" name="email" type="email" label="E-mail" maxLength={200} />
            <Input id="c-tel" name="telephone" type="tel" label="Téléphone" maxLength={40} />
            <div><Envoyer>Ajouter</Envoyer></div>
          </form>
        </Card>
      )}
    </div>
  );
}
