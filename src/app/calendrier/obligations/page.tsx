import { Alerte, Badge, Button, Card, EtatVide, Envoyer, Fichier, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { ONGLETS_CALENDRIER } from "../onglets";
import { basculerObligation, joindrePreuve, voirPreuve } from "./actions";
import { chargerObligations, dateFr, delai } from "./donnees";

const ERREURS: Record<string, string> = {
  droits: "Enregistrement impossible : vérifie tes droits et réessaie.",
  fichier: "Preuve refusée : PDF ou image (PNG, JPG) de 4 Mo maximum.",
};

export default async function PageObligations({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const membre = await requireMember((await getAssoActive())?.id);
  const assos = await chargerObligations(membre);
  const peutCocher = membre.role === "bureau" || membre.role === "admin_espace";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Titre icone="calendrier" sousTitre="Échéances indicatives : vérifie tes statuts et les dates de tes financeurs.">Obligations de l’année</Titre>
        <Onglets label="Calendrier" onglets={ONGLETS_CALENDRIER} actif="/calendrier/obligations" />
      </div>
      {erreur && <Alerte ton="erreur">{ERREURS[erreur] ?? ERREURS.droits}</Alerte>}
      {assos.length === 0 && <EtatVide>Aucune obligation à suivre pour le moment.</EtatVide>}

      {assos.map((asso) => (
          <Card key={asso.id} className="flex flex-col gap-3">
            <h2 className="text-2xl">{asso.nom}</h2>
            <p className="text-sm">
              {asso.lignes.filter((l) => l.fait).length}/{asso.lignes.length} faites · {asso.lignes.filter((l) => !l.fait && l.reste < 0).length} en retard
            </p>
            <ul className="flex flex-col divide-y divide-trait/30">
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
                  {asso.preuves && (l.preuve || peutCocher) && (
                    <div className="flex w-full flex-wrap items-center gap-3 text-sm">
                      {l.preuve && (
                        <form action={voirPreuve}>
                          <input type="hidden" name="asso_id" value={asso.id} />
                          <input type="hidden" name="titre" value={l.titre} />
                          <input type="hidden" name="echeance" value={l.date} />
                          <Button type="submit" variant="secondaire">Preuve : {l.preuve}</Button>
                        </form>
                      )}
                      {peutCocher && (
                        <form action={joindrePreuve} className="flex flex-wrap items-center gap-2">
                          <input type="hidden" name="asso_id" value={asso.id} />
                          <input type="hidden" name="titre" value={l.titre} />
                          <input type="hidden" name="echeance" value={l.date} />
                          <Fichier name="preuve" required accept=".pdf,.png,.jpg,.jpeg" aria-label={`Preuve pour ${l.titre}`} />
                          <Envoyer enCours="Envoi…">{l.preuve ? "Remplacer" : "Joindre la preuve"}</Envoyer>
                        </form>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
      ))}
    </div>
  );
}
