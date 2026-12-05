"use client";

import { useActionState } from "react";
import { Button, Card, Input } from "@/components/ui";
import { enregistrerEvenement, type EtatCreation } from "../actions";

const erreurs: Record<string, string> = {
  droits: "Vous n'avez pas le droit de gérer les événements de cette asso.",
  champs: "Le titre, le début et la fin sont obligatoires.",
  dates: "La fin doit être après le début.",
  enregistrement: "L'enregistrement a échoué, réessayez.",
};

const champ = "w-full rounded-bouton border border-brun bg-papier px-3 py-2";

export function Formulaire({
  assos,
  initial = {},
}: {
  assos: { id: string; nom: string }[];
  initial?: Record<string, string>;
}) {
  // `envoi` remonte le formulaire après chaque réponse pour réafficher la saisie.
  const [{ etat, envoi }, envoyer, enCours] = useActionState(
    async (precedent: { etat: EtatCreation; envoi: number }, donnees: FormData) => ({
      etat: await enregistrerEvenement(precedent.etat, donnees),
      envoi: precedent.envoi + 1,
    }),
    { etat: {} as EtatCreation, envoi: 0 },
  );
  const v = etat.valeurs ?? initial;

  return (
    <div className="flex flex-col gap-4">
      {etat.erreur && <p className="font-semibold text-terracotta">{erreurs[etat.erreur]}</p>}
      <Card ombre>
        <form key={envoi} action={envoyer} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={initial.id ?? ""} />
          <input type="hidden" name="source" value={initial.source ?? ""} />
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Association
            <select name="asso_id" defaultValue={v.asso_id} className={champ}>
              {assos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nom}
                </option>
              ))}
            </select>
          </label>
          <Input id="titre" name="titre" defaultValue={v.titre} label="Titre" required />
          <Input id="lieu" name="lieu" defaultValue={v.lieu} label="Lieu" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input id="debut" name="debut" defaultValue={v.debut} label="Début" type="datetime-local" required />
            <Input id="fin" name="fin" defaultValue={v.fin} label="Fin" type="datetime-local" required />
          </div>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Description
            <textarea name="description" defaultValue={v.description} rows={5} className={champ} />
          </label>
          {etat.alerte && (
            <div role="alert" className="flex flex-col gap-2 rounded-carte border border-brun bg-moutarde p-4">
              <strong>Conflit détecté</strong>
              {etat.alerte.messages.map((m) => (
                <p key={m}>{m}</p>
              ))}
              {etat.alerte.suggestion && (
                <div className="flex flex-wrap items-center gap-3">
                  <p>Créneau libre proposé : {etat.alerte.suggestion.libelle}</p>
                  <Button type="submit" variant="secondaire" name="appliquer" value={etat.alerte.suggestion.creneau} disabled={enCours}>
                    Utiliser ce créneau
                  </Button>
                </div>
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={enCours}>
              {initial.id ? "Enregistrer" : "Créer l'événement"}
            </Button>
            {etat.alerte && (
              <Button type="submit" variant="secondaire" name="confirme" value={etat.alerte.jeton} disabled={enCours}>
                {initial.id ? "Enregistrer quand même" : "Créer quand même"}
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
