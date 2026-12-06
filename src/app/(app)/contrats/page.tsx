import { Alerte, Badge, EtatVide, Card, Envoyer, ExportCsv, Input, Titre } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { ajouterContrat, renouveler } from "./actions";
import { aujourdhui, contexte, dateFr, inactif } from "./commun";

export default async function PageContrats({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, role, ecrit } = await contexte();
  if (role !== "bureau" && role !== "ancien") return <Card>Les contrats sont réservés au bureau et aux anciens.</Card>;
  const { data, error } = await (await createClient())
    .from("contrats")
    .select("id, intitule, fournisseur, echeance, preavis_jours")
    .eq("asso_id", asso.id)
    .order("echeance");
  if (inactif(error?.code)) return <Card>Module Contrats pas encore activé.</Card>;
  if (error) throw new Error(`contrats: ${error.message}`);
  const jour = aujourdhui();

  return (
    <div className="flex flex-col gap-4">
      <Titre icone="tampon" sousTitre={asso.nom}>
        Assurances et contrats
      </Titre>
      {erreur && <Alerte ton="erreur">Enregistrement impossible : vérifie les champs et tes droits.</Alerte>}
      <ExportCsv type="contrats" />
      {data.length === 0 && <EtatVide>Aucun contrat enregistré.</EtatVide>}
      {data.map((c) => {
        const alerte = new Date(Date.parse(c.echeance) - c.preavis_jours * 86_400_000).toISOString().slice(0, 10);
        const etat = c.echeance < jour ? "Expiré" : alerte <= jour ? "À renouveler" : "En cours";
        return (
          <Card key={c.id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl">{c.intitule}</h2>
              <Badge ton={etat === "En cours" ? "sauge" : "terracotta"}>{etat}</Badge>
            </div>
            <p className="text-sm">
              {c.fournisseur && `${c.fournisseur} · `}échéance le {dateFr(c.echeance)} · alerte à partir du {dateFr(alerte)}
            </p>
            {ecrit && (
              <form action={renouveler} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="contrat" value={c.id} />
                <Input id={`e-${c.id}`} label="Nouvelle échéance" name="echeance" type="date" required />
                <Envoyer>Renouvelé</Envoyer>
              </form>
            )}
          </Card>
        );
      })}
      {ecrit && (
        <Card>
          <form action={ajouterContrat} className="grid gap-3 sm:grid-cols-2">
            <h2 className="text-2xl sm:col-span-2">Ajouter un contrat</h2>
            <Input id="intitule" label="Intitulé" name="intitule" required />
            <Input id="fournisseur" label="Assureur ou fournisseur" name="fournisseur" />
            <Input id="echeance" label="Échéance" name="echeance" type="date" required />
            <Input id="preavis_jours" label="Préavis (jours)" name="preavis_jours" type="number" min={0} max={365} defaultValue={60} required />
            <div>
              <Envoyer>Ajouter</Envoyer>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
