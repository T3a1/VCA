import Link from "next/link";
import { notFound } from "next/navigation";
import { Alerte, Badge, Card, Confirmer, Envoyer, Fichier, Input, Onglets, Select, Titre, ZoneTexte } from "@/components/ui";
import { LIBELLES, STATUTS } from "@/lib/subventions";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "../../acces";
import { ONGLETS_TRESORERIE } from "../../onglets";

import { ajouterPiece, enregistrer, retirerPiece, supprimer, voirPiece } from "../actions";
import { RETOURS } from "../retours";

export default async function FicheSubvention({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ retour?: string }> }) {
  const { id } = await params;
  const { retour } = await searchParams;
  const { asso, lit, ecrit } = await contexte();
  if (!lit || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: s } = await supabase.from("subventions").select("*").eq("id", id).eq("asso_id", asso.id).maybeSingle();
  if (!s) notFound();
  const { data: pieces } = await supabase.from("subvention_pieces").select("id, nom").eq("subvention_id", id).order("created_at");
  const message = retour ? RETOURS[retour] : undefined;

  return (
    <div className="flex flex-col gap-6">
      <Titre icone="euro" sousTitre={s.organisme || asso.nom}>{s.titre}</Titre>
      <Onglets onglets={ONGLETS_TRESORERIE} actif="/tresorerie/subventions" label="Trésorerie" />
      <Link href="/tresorerie/subventions" className="font-semibold underline">← Toutes les subventions</Link>
      {message && <Alerte ton={message.ton}>{message.texte}</Alerte>}

      <Card ombre className="max-w-2xl">
        <div className="mb-3 flex items-center gap-2"><h2 className="text-2xl">Suivi</h2><Badge>{LIBELLES[s.statut as keyof typeof LIBELLES]}</Badge></div>
        <form action={enregistrer.bind(null, id)} className="flex flex-col gap-3">
          <fieldset disabled={!ecrit} className="flex flex-col gap-3">
            <Input id="titre" name="titre" label="Titre" defaultValue={s.titre} required maxLength={200} />
            <Input id="organisme" name="organisme" label="Organisme" defaultValue={s.organisme} maxLength={200} />
            <Select id="statut" name="statut" label="Statut" defaultValue={s.statut}>
              {STATUTS.map((x) => <option key={x} value={x}>{LIBELLES[x]}</option>)}
            </Select>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input id="montant_demande" name="montant_demande" label="Montant demandé (€)" inputMode="decimal" defaultValue={String(s.montant_demande).replace(".", ",")} />
              <Input id="montant_accorde" name="montant_accorde" label="Montant accordé (€)" inputMode="decimal" defaultValue={s.montant_accorde === null ? "" : String(s.montant_accorde).replace(".", ",")} />
              <Input id="date_envoi" name="date_envoi" type="date" label="Date d'envoi" defaultValue={s.date_envoi ?? ""} />
              <Input id="date_reponse" name="date_reponse" type="date" label="Date de réponse" defaultValue={s.date_reponse ?? ""} />
              <Input id="echeance" name="echeance" type="date" label="Échéance du compte rendu" defaultValue={s.echeance_compte_rendu ?? ""} />
            </div>
            <ZoneTexte id="notes" name="notes" label="Notes" defaultValue={s.notes} rows={4} maxLength={2000} />
          </fieldset>
          {ecrit && <div><Envoyer enCours="Enregistrement…">Enregistrer</Envoyer></div>}
        </form>
      </Card>

      <Card ombre className="max-w-2xl">
        <h2 className="mb-3 text-2xl">Pièces</h2>
        {(pieces ?? []).length === 0 && <p className="mb-3 text-sm">Aucune pièce (devis, factures, dossier…).</p>}
        <ul className="mb-3 flex flex-col gap-2">
          {(pieces ?? []).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 border-t border-sable pt-2 text-sm">
              <span className="min-w-0 flex-1 break-words">{p.nom}</span>
              <form action={voirPiece.bind(null, id)}><input type="hidden" name="piece" value={p.id} /><button className="font-semibold underline">Ouvrir</button></form>
              {ecrit && <form action={retirerPiece.bind(null, id)}><input type="hidden" name="piece" value={p.id} /><button className="font-semibold underline">Retirer</button></form>}
            </li>
          ))}
        </ul>
        {ecrit && (
          <form action={ajouterPiece.bind(null, id)} className="flex flex-col gap-3">
            <Fichier id="piece" name="piece" label="Ajouter une pièce (PDF, PNG, JPG, DOCX · 6 Mo)" accept=".pdf,.png,.jpg,.jpeg,.docx" required />
            <div><Envoyer enCours="Envoi…">Ajouter</Envoyer></div>
          </form>
        )}
      </Card>

      {ecrit && (
        <form action={supprimer.bind(null, id)} className="max-w-2xl">
          <Confirmer question="Supprimer cette demande et ses pièces ?" titre="Supprimer" confirmation="Supprimer">Supprimer la demande</Confirmer>
        </form>
      )}
    </div>
  );
}
