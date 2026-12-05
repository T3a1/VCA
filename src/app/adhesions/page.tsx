import { Badge, Button, Card, EtatVide, Envoyer } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { basculerPaiement, importer } from "./actions";
import { contexte, inactif } from "./commun";

export default async function PageAdhesions({ searchParams }: { searchParams: Promise<{ erreur?: string; importes?: string; ignorees?: string }> }) {
  const { erreur, importes, ignorees } = await searchParams;
  const { asso, ecrit } = await contexte();
  if (!ecrit) return <Card>Les adhésions sont réservées au bureau de l’association.</Card>;
  const { data, error } = await (await createClient())
    .from("adherents")
    .select("id, nom, email, cotisation, payee")
    .eq("asso_id", asso.id)
    .order("nom");
  if (inactif(error?.code)) return <Card>Module Adhésions pas encore activé.</Card>;
  if (error) throw new Error(`adherents: ${error.message}`);
  const encaisse = data.filter((a) => a.payee).reduce((n, a) => n + Number(a.cotisation), 0);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Adhésions</span> — {asso.nom}
      </h1>
      {erreur && <p role="alert" className="font-semibold text-terracotta">Import impossible : fichier CSV « nom;email;cotisation;payée » de 500 Ko maximum.</p>}
      {importes && <p role="status" className="font-semibold">{Number(importes)} adhérent(s) importé(s), {Number(ignorees)} ligne(s) ignorée(s).</p>}
      <p>
        {data.length} adhérent(s) · {data.filter((a) => a.payee).length} à jour · {encaisse.toFixed(2)} € déclarés payés
      </p>
      <Card>
        <form action={importer} className="flex flex-wrap items-center gap-3">
          <label className="flex min-w-0 max-w-full flex-col gap-1 font-semibold">
            Importer un CSV (nom;email;cotisation;payée) <input type="file" name="csv" accept=".csv,text/csv" required className="max-w-full" />
          </label>
          <Envoyer enCours="Import…">Importer</Envoyer>
        </form>
      </Card>
      {data.length === 0 && <EtatVide>Aucun adhérent.</EtatVide>}
      {data.map((a) => (
        <Card key={a.id} className="flex flex-wrap items-center gap-3">
          <span className="font-semibold">{a.nom}</span>
          <span className="break-all text-sm">{a.email}</span>
          <Badge ton={a.payee ? "sauge" : "terracotta"}>{Number(a.cotisation).toFixed(2)} € · {a.payee ? "payée" : "à payer"}</Badge>
          <form action={basculerPaiement} className="ml-auto">
            <input type="hidden" name="adherent" value={a.id} />
            <input type="hidden" name="payee" value={a.payee ? "0" : "1"} />
            <Button variant="secondaire" type="submit">{a.payee ? "Annuler" : "Marquer payée"}</Button>
          </form>
        </Card>
      ))}
    </div>
  );
}
