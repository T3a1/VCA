import Link from "next/link";
import { Alerte, Badge, Card, Envoyer, EtatVide, Input, Onglets, Select, Titre } from "@/components/ui";
import { aFaire, anneeUniversitaire, libelleAnnee, LIBELLES, tauxObtention, type StatutSubvention } from "@/lib/subventions";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "../acces";
import { euros, somme } from "../montants";
import { ONGLETS_TRESORERIE } from "../onglets";

import { creer } from "./actions";
import { RETOURS } from "./retours";

type Ligne = {
  id: string;
  titre: string;
  organisme: string;
  statut: StatutSubvention;
  montant_demande: number;
  montant_accorde: number | null;
  date_envoi: string | null;
  echeance_compte_rendu: string | null;
  created_at: string;
};

const TON: Record<StatutSubvention, "sable" | "moutarde" | "sauge" | "terracotta"> = {
  brouillon: "sable", prete: "moutarde", envoyee: "moutarde", acceptee: "sauge", refusee: "terracotta", cloturee: "sable",
};

export default async function PageSubventions({ searchParams }: { searchParams: Promise<{ annee?: string; retour?: string }> }) {
  const { annee, retour } = await searchParams;
  const { asso, lit, ecrit } = await contexte();
  if (!lit) return <Card>Les subventions sont réservées au bureau et aux anciens de l’association.</Card>;

  const supabase = await createClient();
  const [{ data, error }, { data: evenements }] = await Promise.all([
    supabase.from("subventions").select("id, titre, organisme, statut, montant_demande, montant_accorde, date_envoi, echeance_compte_rendu, created_at").eq("asso_id", asso.id).order("created_at", { ascending: false }).limit(300),
    supabase.from("evenements").select("id, titre").eq("asso_id", asso.id).order("debut", { ascending: false }).limit(100),
  ]);
  const message = retour ? RETOURS[retour] : undefined;
  if (error) {
    return (
      <>
        <Titre icone="euro" sousTitre={asso.nom}>Subventions</Titre>
      <Onglets onglets={ONGLETS_TRESORERIE} actif="/tresorerie/subventions" label="Trésorerie" />
        <EtatVide>Le suivi des subventions n&apos;est pas encore disponible : la mise à jour de la base reste à appliquer.</EtatVide>
      </>
    );
  }

  const toutes = (data ?? []) as Ligne[];
  const annees = [...new Set([anneeUniversitaire(new Date().toISOString().slice(0, 10)), ...toutes.map((l) => anneeUniversitaire(l.created_at.slice(0, 10)))])].sort((a, b) => b - a);
  const choisie = annees.includes(Number(annee)) ? Number(annee) : annees[0];
  const lignes = toutes.filter((l) => anneeUniversitaire(l.created_at.slice(0, 10)) === choisie);
  const taux = tauxObtention(lignes);
  const taches = aFaire(lignes, new Date().toISOString().slice(0, 10));
  const accordes = lignes.filter((l) => l.statut === "acceptee" || l.statut === "cloturee");

  return (
    <div className="flex flex-col gap-6">
      <Titre icone="euro" sousTitre={asso.nom}>Subventions</Titre>
      <Onglets onglets={ONGLETS_TRESORERIE} actif="/tresorerie/subventions" label="Trésorerie" />
      {message && <Alerte ton={message.ton}>{message.texte}</Alerte>}

      <nav aria-label="Année universitaire" className="flex flex-wrap gap-2">
        {annees.map((a) => (
          <Link key={a} href={`/tresorerie/subventions?annee=${a}`} aria-current={a === choisie ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm font-semibold ${a === choisie ? "border-brun bg-moutarde" : "border-trait hover:bg-sable"}`}>
            {libelleAnnee(a)}
          </Link>
        ))}
      </nav>

      <Card ombre className="grid gap-3 sm:grid-cols-4">
        <p>Demandes<br /><strong className="text-2xl">{lignes.length}</strong></p>
        <p>Montant demandé<br /><strong className="text-2xl">{euros(somme(lignes.map((l) => l.montant_demande)))}</strong></p>
        <p>Montant accordé<br /><strong className="text-2xl">{euros(somme(accordes.map((l) => l.montant_accorde ?? 0)))}</strong></p>
        <p>Taux d&apos;obtention<br /><strong className="text-2xl">{taux === null ? "—" : `${taux} %`}</strong></p>
      </Card>

      <section className="flex flex-col gap-2">
        <h2 className="text-2xl">À faire</h2>
        {taches.length === 0 && <EtatVide>Rien en attente.</EtatVide>}
        <ul className="grid max-w-3xl gap-2">
          {taches.map((t) => (
            <li key={`${t.id}-${t.texte}`}>
              <Link href={`/tresorerie/subventions/${t.id}`} className="flex flex-wrap items-center gap-2 rounded-bouton border border-trait bg-papier px-3 py-2 hover:bg-sable">
                {t.retard && <Badge ton="terracotta">En retard</Badge>}
                <span>{t.texte}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-2xl">Demandes {libelleAnnee(choisie)}</h2>
        {lignes.length === 0 && <EtatVide>Aucune demande cette année.</EtatVide>}
        <ul className="grid max-w-3xl gap-3">
          {lignes.map((l) => (
            <li key={l.id}>
              <Link href={`/tresorerie/subventions/${l.id}`} className="block">
                <Card className="flex flex-wrap items-center gap-2 hover:bg-sable">
                  <span className="min-w-0 flex-1 break-words font-semibold">{l.titre}{l.organisme && <span className="font-normal"> · {l.organisme}</span>}</span>
                  <Badge ton={TON[l.statut]}>{LIBELLES[l.statut]}</Badge>
                  <span>{euros(l.montant_demande)}{l.montant_accorde !== null && ` → ${euros(l.montant_accorde)}`}</span>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {ecrit && (
        <Card ombre className="max-w-xl">
          <h2 className="mb-3 text-2xl">Nouvelle demande</h2>
          <form action={creer} className="flex flex-col gap-3">
            <Input id="titre" name="titre" label="Titre de la demande" required maxLength={200} />
            <Input id="organisme" name="organisme" label="Organisme (école, mairie, CVEC…)" maxLength={200} />
            <Input id="montant" name="montant" label="Montant demandé (€)" inputMode="decimal" />
            <Select id="evenement" name="evenement" label="Événement lié (facultatif)">
              <option value="">Aucun</option>
              {(evenements ?? []).map((e) => <option key={e.id} value={e.id}>{e.titre}</option>)}
            </Select>
            <div><Envoyer enCours="Création…">Créer la demande</Envoyer></div>
          </form>
        </Card>
      )}
    </div>
  );
}
