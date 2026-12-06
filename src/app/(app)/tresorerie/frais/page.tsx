import { Alerte, Badge, Card, Confirmer, EtatVide, Envoyer, Fichier, Input, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { euros } from "../montants";
import { ONGLETS_TRESORERIE } from "../onglets";

import { deposer, refuser, retirer, valider, voirJustificatif } from "./actions";

type Note = {
  id: string;
  demandeur_id: string;
  libelle: string;
  montant: number;
  date_depense: string;
  statut: "en_attente" | "validee" | "refusee";
  motif_refus: string | null;
  justificatif_path: string | null;
  profiles: { nom: string } | { nom: string }[] | null;
};

const RETOURS: Record<string, { ton: "succes" | "erreur"; texte: string }> = {
  depose: { ton: "succes", texte: "Note de frais envoyée au bureau." },
  validee: { ton: "succes", texte: "Note validée : la dépense est ajoutée à la trésorerie." },
  refusee: { ton: "succes", texte: "Note refusée." },
  champs: { ton: "erreur", texte: "Vérifie le libellé et le montant." },
  fichier: { ton: "erreur", texte: "Justificatif obligatoire : PDF, PNG ou JPG de 4 Mo maximum." },
  droits: { ton: "erreur", texte: "Action impossible avec tes droits." },
};
const STATUTS = { en_attente: { label: "En attente", ton: "moutarde" }, validee: { label: "Validée", ton: "sauge" }, refusee: { label: "Refusée", ton: "terracotta" } } as const;

const nomDe = (p: Note["profiles"]) => (Array.isArray(p) ? p[0]?.nom : p?.nom)?.trim() || "Membre";

function Fiche({ n, bureau, moi }: { n: Note; bureau: boolean; moi: boolean }) {
  const s = STATUTS[n.statut];
  const champ = <input type="hidden" name="note" value={n.id} />;
  return (
    <Card className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 break-words font-semibold">{n.libelle}</span>
        <Badge ton={s.ton}>{s.label}</Badge>
        <strong>{euros(n.montant)}</strong>
      </div>
      <p className="text-sm">
        {nomDe(n.profiles)} · {new Date(`${n.date_depense}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "UTC" })}
      </p>
      {n.motif_refus && <p className="text-sm">Motif : {n.motif_refus}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {n.justificatif_path && (
          <form action={voirJustificatif}>
            {champ}
            <button className="text-sm font-semibold underline">Voir le justificatif</button>
          </form>
        )}
        {bureau && n.statut === "en_attente" && (
          <>
            <form action={valider}>
              {champ}
              <Envoyer enCours="Validation…">Valider</Envoyer>
            </form>
            <form action={refuser} className="flex flex-wrap items-center gap-2">
              {champ}
              <Input id={`motif-${n.id}`} name="motif" aria-label="Motif du refus" placeholder="Motif (facultatif)" maxLength={300} className="min-w-48" />
              <Confirmer question="Refuser cette note de frais ?" titre="Refuser" confirmation="Refuser">Refuser</Confirmer>
            </form>
          </>
        )}
        {(bureau || moi) && n.statut === "en_attente" && (
          <form action={retirer}>
            {champ}
            <button className="text-sm font-semibold underline">Retirer</button>
          </form>
        )}
      </div>
    </Card>
  );
}

export default async function NotesDeFrais({ searchParams }: { searchParams: Promise<{ retour?: string }> }) {
  const { retour } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const bureau = m.role === "bureau";
  const { data, error } = m.assoId
    ? await (await createClient())
        .from("notes_frais")
        .select("id, demandeur_id, libelle, montant, date_depense, statut, motif_refus, justificatif_path, profiles(nom)")
        .eq("asso_id", m.assoId)
        .order("created_at", { ascending: false })
        .limit(200)
    : { data: [], error: null };
  const notes = (data ?? []) as unknown as Note[];
  const aTraiter = notes.filter((n) => n.statut === "en_attente");
  const mesNotes = notes.filter((n) => n.demandeur_id === m.userId);
  const message = retour ? RETOURS[retour] : undefined;

  return (
    <div className="flex flex-col gap-6">
      <Titre icone="euro" sousTitre="Dépose un justificatif : le bureau valide, la dépense entre alors dans la trésorerie.">
        Notes de frais
      </Titre>
      <Onglets onglets={ONGLETS_TRESORERIE} actif="/tresorerie/frais" label="Trésorerie" />
      {message && <Alerte ton={message.ton}>{message.texte}</Alerte>}
      {error && <EtatVide>Les notes de frais ne sont pas encore disponibles : la mise à jour de la base reste à appliquer.</EtatVide>}
      {!error && (
        <>
          <Card ombre className="max-w-xl">
            <h2 className="mb-3 text-2xl">Nouvelle note de frais</h2>
            <form action={deposer} className="flex flex-col gap-3">
              <Input id="libelle" name="libelle" label="Ce que tu as payé" maxLength={200} required />
              <Input id="montant" name="montant" label="Montant (€)" inputMode="decimal" required />
              <Input id="date" name="date" type="date" label="Date de la dépense" />
              <Fichier id="justificatif" name="justificatif" label="Justificatif (PDF, PNG, JPG, 4 Mo)" accept=".pdf,.png,.jpg,.jpeg" required />
              <div><Envoyer enCours="Envoi…">Envoyer au bureau</Envoyer></div>
            </form>
          </Card>
          {bureau && (
            <section className="flex flex-col gap-3">
              <h2 className="text-2xl">À traiter ({aTraiter.length})</h2>
              {aTraiter.length === 0 && <EtatVide>Aucune note en attente.</EtatVide>}
              <ul className="grid max-w-3xl gap-3">
                {aTraiter.map((n) => <li key={n.id}><Fiche n={n} bureau moi={n.demandeur_id === m.userId} /></li>)}
              </ul>
            </section>
          )}
          <section className="flex flex-col gap-3">
            <h2 className="text-2xl">{bureau ? "Toutes les notes" : "Mes notes"}</h2>
            {(bureau ? notes : mesNotes).length === 0 && <EtatVide>Aucune note de frais pour le moment.</EtatVide>}
            <ul className="grid max-w-3xl gap-3">
              {(bureau ? notes.filter((n) => n.statut !== "en_attente") : mesNotes).map((n) => (
                <li key={n.id}><Fiche n={n} bureau={bureau} moi={n.demandeur_id === m.userId} /></li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
