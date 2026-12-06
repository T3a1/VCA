import { Alerte, Badge, Button, Card, EtatVide, Envoyer, ExportCsv, Input, Select, Titre } from "@/components/ui";
import { getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { ajouterMateriel, preter, rendre } from "./actions";
import { aujourdhui, contexte, dateFr, inactif } from "./commun";

type Pret = { id: string; materiel_id: string; asso_id: string; emprunteur_id: string; quantite: number; retour_prevu: string };

export default async function PageMateriel({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, ecrit } = await contexte();
  const { assos } = await getContexte();
  const voisines = assos.filter((a) => a.espace_id === asso.espace_id);
  const nomAsso = (id: string) => voisines.find((a) => a.id === id)?.nom ?? "?";

  const supabase = await createClient();
  const [inventaire, enCours] = await Promise.all([
    supabase.from("materiels").select("id, asso_id, nom, quantite").in("asso_id", voisines.map((a) => a.id)).order("nom"),
    supabase.from("prets").select("id, materiel_id, asso_id, emprunteur_id, quantite, retour_prevu").is("rendu_le", null),
  ]);
  if (inactif(inventaire.error?.code)) return <Card>Module Matériel pas encore activé.</Card>;
  if (inventaire.error || enCours.error) throw new Error(`materiel: ${(inventaire.error ?? enCours.error)!.message}`);
  const prets = enCours.data as Pret[];

  return (
    <div className="flex flex-col gap-4">
      <Titre icone="boite" sousTitre={asso.nom}>
        Matériel de l’espace
      </Titre>
      {erreur && <Alerte ton="erreur">Impossible : vérifie le stock disponible, les champs et tes droits.</Alerte>}
      {ecrit && <ExportCsv type="materiel" />}
      {ecrit && <a href="/import/materiel" className="self-start font-semibold underline">Importer un CSV avec aperçu</a>}
      {inventaire.data.length === 0 && <EtatVide>Aucun matériel déclaré.</EtatVide>}
      {inventaire.data.map((m) => {
        const sorties = prets.filter((p) => p.materiel_id === m.id);
        const mien = m.asso_id === asso.id;
        // Le détail des prêts n'est lisible que par les deux assos concernées.
        const libre = m.quantite - sorties.reduce((n, p) => n + p.quantite, 0);
        return (
          <Card key={m.id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl">{m.nom}</h2>
              <Badge>{nomAsso(m.asso_id)}</Badge>
              <Badge ton={mien && libre === 0 ? "terracotta" : "sauge"}>{mien ? `${libre}/${m.quantite} disponibles` : `${m.quantite} au total`}</Badge>
            </div>
            {sorties.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-2 text-sm">
                <span>
                  {p.quantite} prêté(s) à {nomAsso(p.emprunteur_id)}, retour le {dateFr(p.retour_prevu)}
                </span>
                {p.retour_prevu < aujourdhui() && <Badge ton="terracotta">En retard</Badge>}
                {mien && ecrit && (
                  <form action={rendre}>
                    <input type="hidden" name="pret" value={p.id} />
                    <Button variant="secondaire" type="submit">Marquer rendu</Button>
                  </form>
                )}
              </div>
            ))}
            {mien && ecrit && libre > 0 && (
              <form action={preter} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="materiel" value={m.id} />
                <Select id={`e-${m.id}`} label="Prêter à" name="emprunteur">
                  {voisines.filter((a) => a.id !== asso.id).map((a) => (
                    <option key={a.id} value={a.id}>{a.nom}</option>
                  ))}
                </Select>
                <Input id={`q-${m.id}`} label="Quantité" name="quantite" type="number" min={1} max={libre} defaultValue={1} required />
                <Input id={`r-${m.id}`} label="Retour prévu" name="retour_prevu" type="date" min={aujourdhui()} required />
                <Envoyer>Prêter</Envoyer>
              </form>
            )}
          </Card>
        );
      })}
      {ecrit && (
        <Card>
          <form action={ajouterMateriel} className="flex flex-wrap items-end gap-3">
            <Input id="nom" label="Nouveau matériel" name="nom" required />
            <Input id="quantite" label="Quantité" name="quantite" type="number" min={1} defaultValue={1} required />
            <Envoyer>Ajouter</Envoyer>
          </form>
        </Card>
      )}
    </div>
  );
}
