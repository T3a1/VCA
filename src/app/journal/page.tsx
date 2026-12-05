import { redirect } from "next/navigation";
import { Badge, Card, EtatVide } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";

const ACTIONS: Record<string, string> = { depot: "Dépôt", suppression: "Suppression", transfert: "Transfert" };

export default async function PageJournal() {
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const { role } = await requireMember(asso.id);
  if (role !== "bureau") return <Card>Le journal d’activité est réservé au bureau de l’association.</Card>;

  const supabase = await createClient();
  const [journal, membres] = await Promise.all([
    supabase
      .from("journal")
      .select("id, auteur_id, action, objet, cible_id, created_at")
      .eq("asso_id", asso.id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("membres").select("user_id, profiles(nom)").eq("asso_id", asso.id),
  ]);
  const error = journal.error ?? membres.error;
  // Table absente tant que la migration n'est pas appliquée.
  if (error?.code === "PGRST205" || error?.code === "42P01") return <Card>Journal d’activité pas encore activé.</Card>;
  if (error) throw new Error(`journal: ${error.message}`);

  const noms = new Map(membres.data!.map((m) => [m.user_id as string, [m.profiles].flat()[0]?.nom as string | undefined]));
  const nom = (id: string | null) => (id && noms.get(id)) || "un ancien compte";

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Journal</span> — {asso.nom}
      </h1>
      <p>Les 100 dernières actions : documents déposés ou supprimés, accès transférés.</p>
      {journal.data!.length === 0 ? (
        <EtatVide>Aucune activité pour le moment.</EtatVide>
      ) : (
        <Card>
          <ul className="flex flex-col gap-3">
            {journal.data!.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center gap-2 border-b border-sable pb-2">
                <Badge>{ACTIONS[j.action]}</Badge>
                <span className="min-w-0 break-words font-semibold">{j.objet}</span>
                <span className="text-sm">
                  {j.auteur_id ? `par ${nom(j.auteur_id)}` : "traitement automatique"}
                  {j.action === "transfert" && ` à ${nom(j.cible_id)}`} ·{" "}
                  {new Date(j.created_at).toLocaleString("fr-FR", {
                    timeZone: "Europe/Paris",
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
