import Link from "next/link";
import { Badge, Button, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { basculerObligation } from "./actions";
import { chargerObligations, dateFr, delai } from "./donnees";

export default async function PageObligations({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const membre = await requireMember((await getAssoActive())?.id);
  const assos = await chargerObligations(membre);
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
      {erreur && <p role="alert" className="font-semibold text-terracotta">La case n’a pas pu être enregistrée : vérifiez vos droits et réessayez.</p>}
      <p className="text-sm">Échéances indicatives : vérifiez vos statuts et les dates de vos financeurs.</p>

      {assos.map((asso) => (
          <Card key={asso.id} className="flex flex-col gap-3">
            <h2 className="text-2xl">{asso.nom}</h2>
            <ul className="flex flex-col divide-y divide-brun/30">
              {asso.lignes.map((l) => (
                <li key={l.titre} className={`flex flex-wrap items-center justify-between gap-3 py-2 ${l.urgente ? "border-l-4 border-l-terracotta pl-3" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{l.titre}</p>
                    <p className="text-sm">{l.description}</p>
                  </div>
                  <Badge ton={l.fait ? "sauge" : l.urgente ? "terracotta" : "moutarde"}>
                    {l.fait ? "Fait" : l.urgente ? delai(l.reste) : "À faire"} · {dateFr(l.date)}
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
      ))}
    </div>
  );
}
