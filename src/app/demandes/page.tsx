import { redirect } from "next/navigation";
import { Badge, Button, Card, EtatVide, Envoyer, Input } from "@/components/ui";
import { dateFr, inactif } from "@/app/materiel/commun";
import { getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { deposer, repondre } from "./actions";

const STATUTS = {
  en_attente: ["En attente", "moutarde"],
  acceptee: ["Acceptée", "sauge"],
  refusee: ["Refusée", "terracotta"],
} as const;

export default async function PageDemandes({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { assos, active, membres } = await getContexte();
  if (!active) redirect("/espaces");
  const admin = membres.some((m) => m.role === "admin_espace" && m.espace_id === active.espace_id);
  const bureau = membres.some((m) => m.role === "bureau" && m.asso_id === active.id);
  if (!admin && !bureau) return <Card>Les demandes sont suivies par le bureau de l’asso.</Card>;

  // L'admin voit toutes les assos de l'espace, le bureau la sienne.
  const ids = admin ? assos.filter((a) => a.espace_id === active.espace_id).map((a) => a.id) : [active.id];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("demandes")
    .select("id, asso_id, type, objet, statut, reponse, created_at")
    .in("asso_id", ids)
    .order("created_at", { ascending: false });
  if (inactif(error?.code)) return <Card>Module Demandes pas encore activé.</Card>;
  if (error) throw new Error(`demandes: ${error.message}`);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Demandes</span> à l’espace
      </h1>
      {erreur && <p role="alert" className="font-semibold text-terracotta">Impossible : vérifiez les champs et vos droits.</p>}
      {data.length === 0 && <EtatVide>Aucune demande.</EtatVide>}
      {data.map((d) => {
        const [libelle, ton] = STATUTS[d.statut as keyof typeof STATUTS];
        return (
          <Card key={d.id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge ton={ton}>{libelle}</Badge>
              <Badge>{d.type}</Badge>
              <span className="font-semibold">{assos.find((a) => a.id === d.asso_id)?.nom}</span>
              <span className="text-sm">{dateFr(d.created_at)}</span>
            </div>
            <p>{d.objet}</p>
            {d.reponse && <p className="text-sm">Réponse : {d.reponse}</p>}
            {admin && d.statut === "en_attente" && (
              <form action={repondre} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={d.id} />
                <Input id={`reponse-${d.id}`} name="reponse" label="Réponse" maxLength={500} />
                <Button type="submit" name="statut" value="acceptee">Accepter</Button>
                <Button type="submit" name="statut" value="refusee" variant="secondaire">Refuser</Button>
              </form>
            )}
          </Card>
        );
      })}
      {bureau && (
        <Card>
          <form action={deposer} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 font-semibold">
              Type
              <select name="type" className="rounded-bouton border border-brun bg-papier px-3 py-2">
                <option value="salle">Salle</option>
                <option value="subvention">Subvention</option>
                <option value="autre">Autre</option>
              </select>
            </label>
            <Input id="objet" name="objet" label={`Demande de ${active.nom}`} required maxLength={500} />
            <Envoyer>Envoyer la demande</Envoyer>
          </form>
        </Card>
      )}
    </div>
  );
}
