import Link from "next/link";
import { Alerte, Badge, Card, Envoyer, EtatVide, ExportCsv, Fichier, Input, Onglets, Select, Titre } from "@/components/ui";
import { aFaire, libelleAnnee, anneeUniversitaire, tauxObtention, type StatutSubvention } from "@/lib/subventions";
import { anneesDisponibles, deLAnnee, parMois, repartition } from "@/lib/tresorerie";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "./acces";
import { ajouterBudget, ajouterDepense } from "./actions";
import { Depenses, type Depense } from "./Depenses";
import { Graphique, GraphiqueMois, GraphiqueRepartition } from "./Graphique";
import { euros, somme } from "./montants";
import { ONGLETS_TRESORERIE } from "./onglets";

const ERREURS: Record<string, string> = {
  champs: "Enregistrement impossible : vérifie le libellé et le montant.",
  fichier: "Justificatif refusé : PDF, PNG ou JPG de 4 Mo maximum.",
  droits: "Tu n'as pas les droits pour cette action.",
};

export default async function PageTresorerie({ searchParams }: { searchParams: Promise<{ erreur?: string; annee?: string }> }) {
  const { erreur, annee } = await searchParams;
  const { asso, lit, ecrit } = await contexte();
  if (!lit) return <Card>La trésorerie est réservée au bureau et aux anciens de l’association.</Card>;

  const supabase = await createClient();
  const [budgets, depenses, evenements, subs, frais] = await Promise.all([
    supabase.from("budgets").select("id, titre, montant_prevu, evenement_id, created_at").eq("asso_id", asso.id).order("created_at"),
    supabase
      .from("depenses")
      .select("id, budget_id, libelle, montant, date_depense, justificatif_path")
      .eq("asso_id", asso.id)
      .order("date_depense", { ascending: false }),
    supabase.from("evenements").select("id, titre").eq("asso_id", asso.id).order("debut", { ascending: false }),
    // Modules voisins : si leur table n'existe pas encore, on les ignore.
    supabase.from("subventions").select("id, titre, statut, montant_demande, montant_accorde, date_envoi, echeance_compte_rendu, created_at").eq("asso_id", asso.id).limit(300),
    supabase.from("notes_frais").select("id", { count: "exact", head: true }).eq("asso_id", asso.id).eq("statut", "en_attente"),
  ]);
  const error = budgets.error ?? depenses.error ?? evenements.error;
  // Tables absentes tant que la migration n'est pas appliquée.
  if (error?.code === "PGRST205" || error?.code === "42P01") return <Card>Module Trésorerie pas encore activé.</Card>;
  if (error) throw new Error(`tresorerie: ${error.message}`);

  const aujourdhui = new Date().toISOString().slice(0, 10);
  const toutes = depenses.data as Depense[];
  const annees = anneesDisponibles([...toutes.map((d) => d.date_depense), ...budgets.data!.map((b) => String(b.created_at).slice(0, 10))], aujourdhui);
  const choisie = annees.includes(Number(annee)) ? Number(annee) : annees[0];
  const lignes = deLAnnee(toutes, choisie);
  const budgetsAnnee = budgets.data!.filter((b) => anneeUniversitaire(String(b.created_at).slice(0, 10)) === choisie);
  const subsAnnee = (subs.error ? [] : subs.data!).filter((s) => anneeUniversitaire(String(s.created_at).slice(0, 10)) === choisie);
  const accordees = subsAnnee.filter((s) => s.statut === "acceptee" || s.statut === "cloturee");
  const nbFrais = frais.error ? 0 : (frais.count ?? 0);
  const sansPiece = lignes.filter((d) => !d.justificatif_path).length;
  const taches = aFaire(subsAnnee.map((s) => ({ id: s.id as string, titre: s.titre as string, statut: s.statut as StatutSubvention, date_envoi: s.date_envoi as string | null, echeance_compte_rendu: s.echeance_compte_rendu as string | null })), aujourdhui);
  const titres = new Map(evenements.data!.map((e) => [e.id, e.titre]));
  const prevu = somme(budgetsAnnee.map((b) => b.montant_prevu));
  const depense = somme(lignes.map((d) => d.montant));
  const horsBudget = lignes.filter((d) => !d.budget_id);

  const comparaison = budgetsAnnee.map((b) => ({
    id: b.id as string,
    titre: b.titre as string,
    prevu: Number(b.montant_prevu),
    reel: somme(lignes.filter((d) => d.budget_id === b.id).map((d) => d.montant)),
  }));
  if (horsBudget.length > 0)
    comparaison.push({ id: "hors", titre: "Hors budget", prevu: 0, reel: somme(horsBudget.map((d) => d.montant)) });

  const parts = repartition(comparaison.map((c) => ({ titre: c.titre, total: c.reel })));
  const solde = (reste: number) => (
    <strong className={reste < 0 ? "text-terracotta" : ""}>{euros(reste)}</strong>
  );

  return (
    <div className="flex flex-col gap-4">
      <Titre icone="euro" sousTitre={asso.nom}>
        Trésorerie
      </Titre>
      {erreur && ERREURS[erreur] && <Alerte ton="erreur">{ERREURS[erreur]}</Alerte>}

      <Onglets onglets={ONGLETS_TRESORERIE} actif="/tresorerie" label="Trésorerie" />
      <nav aria-label="Année universitaire" className="flex flex-wrap gap-2">
        {annees.map((a) => (
          <Link key={a} href={`/tresorerie?annee=${a}`} aria-current={a === choisie ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm font-semibold ${a === choisie ? "border-brun bg-moutarde" : "border-trait hover:bg-sable"}`}>
            {libelleAnnee(a)}
          </Link>
        ))}
      </nav>

      <Card ombre className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <p>Prévu<br /><strong className="text-2xl">{euros(prevu)}</strong></p>
        <p>Dépensé<br /><strong className="text-2xl">{euros(depense)}</strong></p>
        <p>Solde<br /><span className="text-2xl">{solde(somme([prevu, -depense]))}</span></p>
        <p>Subventions demandées<br /><strong className="text-2xl">{euros(somme(subsAnnee.map((s) => s.montant_demande)))}</strong></p>
        <p>Subventions accordées<br /><strong className="text-2xl">{euros(somme(accordees.map((s) => s.montant_accorde ?? 0)))}</strong></p>
        <p>Taux d&apos;obtention<br /><strong className="text-2xl">{(() => { const t = tauxObtention(subsAnnee.map((s) => ({ statut: s.statut as StatutSubvention, montant_accorde: s.montant_accorde as number | null }))); return t === null ? "—" : `${t} %`; })()}</strong></p>
      </Card>

      <section className="flex flex-col gap-2">
        <h2 className="text-2xl">À faire</h2>
        <ul className="grid max-w-3xl gap-2">
          {ecrit && nbFrais > 0 && (
            <li><Link href="/tresorerie/frais" className="flex items-center gap-2 rounded-bouton border border-trait bg-papier px-3 py-2 hover:bg-sable"><Badge ton="moutarde">{nbFrais}</Badge>note{nbFrais > 1 ? "s" : ""} de frais à valider</Link></li>
          )}
          {sansPiece > 0 && (
            <li className="flex items-center gap-2 rounded-bouton border border-trait bg-papier px-3 py-2"><Badge ton="terracotta">{sansPiece}</Badge>dépense{sansPiece > 1 ? "s" : ""} sans justificatif</li>
          )}
          {comparaison.filter((c) => c.reel > c.prevu && c.id !== "hors").map((c) => (
            <li key={c.id} className="flex items-center gap-2 rounded-bouton border border-trait bg-papier px-3 py-2"><Badge ton="terracotta">Dépassement</Badge>{c.titre}</li>
          ))}
          {taches.map((t) => (
            <li key={`${t.id}-${t.texte}`}><Link href={`/tresorerie/subventions/${t.id}`} className="flex flex-wrap items-center gap-2 rounded-bouton border border-trait bg-papier px-3 py-2 hover:bg-sable">{t.retard && <Badge ton="terracotta">En retard</Badge>}{t.texte}</Link></li>
          ))}
        </ul>
        {(!ecrit || nbFrais === 0) && sansPiece === 0 && taches.length === 0 && !comparaison.some((c) => c.reel > c.prevu && c.id !== "hors") && <EtatVide>Rien en attente.</EtatVide>}
      </section>

      {comparaison.length > 0 && (
        <>
          <ExportCsv type="tresorerie" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Graphique lignes={comparaison} />
            <div className="flex flex-col gap-4">
              <GraphiqueRepartition parts={parts} />
              <GraphiqueMois mois={parMois(lignes)} />
            </div>
          </div>
        </>
      )}

      {budgetsAnnee.length === 0 && lignes.length === 0 && <EtatVide>Aucun budget pour le moment.</EtatVide>}
      {budgetsAnnee.map((b) => {
        const siennes = lignes.filter((d) => d.budget_id === b.id);
        const total = somme(siennes.map((d) => d.montant));
        return (
          <Card key={b.id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl">{b.titre}</h2>
              {b.evenement_id && titres.has(b.evenement_id) && <Badge>{titres.get(b.evenement_id)}</Badge>}
            </div>
            <p>
              Prévu {euros(b.montant_prevu)} · Dépensé {euros(total)} · Solde {solde(somme([b.montant_prevu, -total]))}
            </p>
            <Depenses depenses={siennes} ecrit={ecrit} />
          </Card>
        );
      })}
      {horsBudget.length > 0 && (
        <Card className="flex flex-col gap-2">
          <h2 className="text-2xl">Hors budget</h2>
          <Depenses depenses={horsBudget} ecrit={ecrit} />
        </Card>
      )}

      {ecrit && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <form action={ajouterDepense} className="flex flex-col gap-3">
              <h2 className="text-2xl">Ajouter une dépense</h2>
              <Input id="libelle" label="Libellé" name="libelle" required maxLength={200} />
              <Input id="montant-depense" label="Montant (€)" name="montant" required inputMode="decimal" />
              <Input id="date" label="Date" name="date" type="date" />
              <Select id="budget" label="Budget" name="budget">
                <option value="">Hors budget</option>
                {budgets.data!.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.titre}
                  </option>
                ))}
              </Select>
              <Fichier id="justificatif" label="Justificatif (PDF, PNG, JPG · 4 Mo)" name="justificatif" accept=".pdf,.png,.jpg,.jpeg" />
              <Envoyer>Ajouter la dépense</Envoyer>
            </form>
          </Card>
          <Card>
            <form action={ajouterBudget} className="flex flex-col gap-3">
              <h2 className="text-2xl">Créer un budget</h2>
              <Input id="titre" label="Nom" name="titre" required maxLength={200} />
              <Input id="montant-budget" label="Montant prévu (€)" name="montant" required inputMode="decimal" />
              <Select id="evenement" label="Événement lié (facultatif)" name="evenement">
                <option value="">Aucun</option>
                {evenements.data!.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.titre}
                  </option>
                ))}
              </Select>
              <Envoyer>Créer le budget</Envoyer>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
