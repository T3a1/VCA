import Link from "next/link";
import { Badge, Button, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { basculerObligation } from "./actions";
import { echeance, obligationsPour, type TypeAsso } from "./referentiel";

export default async function PageObligations() {
  const membre = await requireMember();
  const supabase = await createClient();
  let requete = supabase.from("assos").select("id, nom, type").eq("espace_id", membre.espaceId);
  if (membre.role !== "admin_espace") requete = requete.eq("id", membre.assoId!);
  const { data: assos, error } = await requete.order("nom");
  if (error) throw new Error(`assos: ${error.message}`);

  const { data: suivi, error: erreurSuivi } = await supabase
    .from("obligations_asso")
    .select("asso_id, titre, echeance, fait")
    .in("asso_id", assos.map((a) => a.id));
  if (erreurSuivi) throw new Error(`obligations: ${erreurSuivi.message}`);

  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const peutCocher = membre.role === "bureau" || membre.role === "admin_espace";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">
          <span className="surligne">Obligations</span> de l’année
        </h1>
        <Link className="rounded-bouton border border-brun bg-papier px-3 py-1 font-semibold" href="/calendrier">
          ← Calendrier
        </Link>
      </header>
      <p className="text-sm">Échéances indicatives : vérifiez vos statuts et les dates de vos financeurs.</p>

      {assos.map((asso) => {
        const lignes = obligationsPour(asso.type as TypeAsso)
          .map((o) => {
            const date = echeance(o.mois, aujourdhui);
            const fait = suivi.some((s) => s.asso_id === asso.id && s.titre === o.titre && s.echeance === date && s.fait);
            return { ...o, date, fait };
          })
          .sort((a, b) => a.date.localeCompare(b.date));
        return (
          <Card key={asso.id} className="flex flex-col gap-3">
            <h2 className="text-2xl">{asso.nom}</h2>
            <ul className="flex flex-col divide-y divide-brun/30">
              {lignes.map((l) => (
                <li key={l.titre} className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{l.titre}</p>
                    <p className="text-sm">{l.description}</p>
                  </div>
                  <Badge ton={l.fait ? "sauge" : l.date < aujourdhui ? "terracotta" : "moutarde"}>
                    {l.fait ? "Fait" : l.date < aujourdhui ? "En retard" : "À faire"} ·{" "}
                    {new Date(l.date).toLocaleDateString("fr-FR", { timeZone: "UTC" })}
                  </Badge>
                  {peutCocher && (
                    <form action={basculerObligation}>
                      <input type="hidden" name="asso_id" value={asso.id} />
                      <input type="hidden" name="titre" value={l.titre} />
                      <input type="hidden" name="echeance" value={l.date} />
                      <input type="hidden" name="fait" value={l.fait ? "0" : "1"} />
                      <Button variant="secondaire" type="submit">{l.fait ? "Annuler" : "Marquer fait"}</Button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
