import { Alerte, Badge, Card, Envoyer, EtatVide, ExportCsv, Fichier, Input, Select, Titre } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "./acces";
import { ajouterBudget, ajouterDepense } from "./actions";
import { Depenses, type Depense } from "./Depenses";
import { Graphique } from "./Graphique";
import { euros, somme } from "./montants";

const ERREURS: Record<string, string> = {
  champs: "Enregistrement impossible : vérifie le libellé et le montant.",
  fichier: "Justificatif refusé : PDF, PNG ou JPG de 4 Mo maximum.",
  droits: "Tu n'as pas les droits pour cette action.",
};

export default async function PageTresorerie({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, lit, ecrit } = await contexte();
  if (!lit) return <Card>La trésorerie est réservée au bureau et aux anciens de l’association.</Card>;

  const supabase = await createClient();
  const [budgets, depenses, evenements] = await Promise.all([
    supabase.from("budgets").select("id, titre, montant_prevu, evenement_id").eq("asso_id", asso.id).order("created_at"),
    supabase
      .from("depenses")
      .select("id, budget_id, libelle, montant, date_depense, justificatif_path")
      .eq("asso_id", asso.id)
      .order("date_depense", { ascending: false }),
    supabase.from("evenements").select("id, titre").eq("asso_id", asso.id).order("debut", { ascending: false }),
  ]);
  const error = budgets.error ?? depenses.error ?? evenements.error;
  // Tables absentes tant que la migration n'est pas appliquée.
  if (error?.code === "PGRST205" || error?.code === "42P01") return <Card>Module Trésorerie pas encore activé.</Card>;
  if (error) throw new Error(`tresorerie: ${error.message}`);

  const lignes = depenses.data as Depense[];
  const titres = new Map(evenements.data!.map((e) => [e.id, e.titre]));
  const prevu = somme(budgets.data!.map((b) => b.montant_prevu));
  const depense = somme(lignes.map((d) => d.montant));
  const horsBudget = lignes.filter((d) => !d.budget_id);

  const comparaison = budgets.data!.map((b) => ({
    id: b.id as string,
    titre: b.titre as string,
    prevu: Number(b.montant_prevu),
    reel: somme(lignes.filter((d) => d.budget_id === b.id).map((d) => d.montant)),
  }));
  if (horsBudget.length > 0)
    comparaison.push({ id: "hors", titre: "Hors budget", prevu: 0, reel: somme(horsBudget.map((d) => d.montant)) });

  const solde = (reste: number) => (
    <strong className={reste < 0 ? "text-terracotta" : ""}>{euros(reste)}</strong>
  );

  return (
    <div className="flex flex-col gap-4">
      <Titre icone="euro" sousTitre={asso.nom}>
        Trésorerie
      </Titre>
      {erreur && ERREURS[erreur] && <Alerte ton="erreur">{ERREURS[erreur]}</Alerte>}

      <Card ombre className="grid gap-3 sm:grid-cols-3">
        <p>
          Prévu
          <br />
          <strong className="text-2xl">{euros(prevu)}</strong>
        </p>
        <p>
          Dépensé
          <br />
          <strong className="text-2xl">{euros(depense)}</strong>
        </p>
        <p>
          Solde
          <br />
          <span className="text-2xl">{solde(somme([prevu, -depense]))}</span>
        </p>
      </Card>

      {comparaison.length > 0 && (
        <>
          <ExportCsv type="tresorerie" />
          <Graphique lignes={comparaison} />
        </>
      )}

      {budgets.data!.length === 0 && lignes.length === 0 && <EtatVide>Aucun budget pour le moment.</EtatVide>}
      {budgets.data!.map((b) => {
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
