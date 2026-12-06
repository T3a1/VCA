import { Alerte, Badge, Button, Card, EtatVide, Envoyer, ExportCsv, Fichier, Titre } from "@/components/ui";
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
      <Titre icone="carte" sousTitre={asso.nom}>
        Adhésions
      </Titre>
      {erreur && <Alerte ton="erreur">Import impossible : fichier CSV « nom;email;cotisation;payée » de 500 Ko maximum.</Alerte>}
      {importes && (
        <Alerte ton="succes">
          {Number(importes)} adhérent(s) importé(s), {Number(ignorees)} ligne(s) ignorée(s).
        </Alerte>
      )}
      <p>
        {data.length} adhérent(s) · {data.filter((a) => a.payee).length} à jour · {encaisse.toFixed(2)} € déclarés payés
      </p>
      <ExportCsv type="adhesions" />
      <a href="/import/adhesions" className="self-start font-semibold underline">Importer un CSV avec aperçu</a>
      <Card>
        <form action={importer} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <Fichier id="csv" label="Importer un CSV (nom;email;cotisation;payée)" name="csv" accept=".csv,text/csv" required />
          </div>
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
