import { Alerte, Badge, Button, Card } from "@/components/ui";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { peutGerer } from "../../donnees";
import { inviter, retirer } from "./actions";

const champ = "rounded-bouton border border-trait bg-papier px-3 py-2";

export async function Coorganisation({ evenement, echec }: { evenement: { id: string; asso_id: string }; echec: boolean }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("evenement_coorganisateurs")
    .select("asso_id, assos(nom)")
    .eq("evenement_id", evenement.id);
  // Table absente tant que la migration n'est pas appliquée : la fiche reste utilisable.
  if (error) {
    console.error(error.message);
    return null;
  }
  const membre = await getCurrentMember(evenement.asso_id);
  const porteuse = !!membre && peutGerer(membre);
  const dejaLa = new Set([evenement.asso_id, ...data.map((c) => c.asso_id as string)]);
  const candidates = porteuse
    ? ((await supabase.from("assos").select("id, nom").eq("espace_id", membre.espaceId).order("nom")).data ?? []).filter((a) => !dejaLa.has(a.id))
    : [];
  if (!porteuse && data.length === 0) return null;

  return (
    <Card className="flex flex-col gap-3">
      <h2 id="coorganisation" className="text-2xl">Co-organisation</h2>
      {echec && <Alerte ton="erreur">La modification n’a pas été enregistrée.</Alerte>}
      {data.length === 0 && <p>Cet événement n’a pas de co-organisateur.</p>}
      <ul className="flex flex-wrap gap-2">
        {data.map((c) => (
          <li key={c.asso_id as string} className="flex items-center gap-1">
            <Badge ton="sauge">{([c.assos].flat()[0] as { nom: string } | null)?.nom}</Badge>
            {porteuse && (
              <form action={retirer.bind(null, evenement.id, c.asso_id as string)}>
                <Button type="submit" variant="doux" aria-label="Retirer ce co-organisateur">×</Button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <p className="text-sm">Le bureau d’une asso co-organisatrice modifie l’événement, sa checklist, ses bénévoles et ses inscriptions.</p>
      {porteuse && candidates.length > 0 && (
        <form action={inviter.bind(null, evenement.id)} className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Inviter une asso
            <select name="asso" className={champ}>
              {candidates.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nom}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="secondaire">Inviter</Button>
        </form>
      )}
    </Card>
  );
}
