"use client";

import { useActionState } from "react";
import { Alerte, Button, Input, Select } from "@/components/ui";
import { reserver, type EtatReservation } from "./actions";

type Choix = { id: string; nom: string }[];

export function Reserver({ lieux, assos, assoActive }: { lieux: Choix; assos: Choix; assoActive: string }) {
  // `envoi` remonte le formulaire après chaque réponse pour réafficher la saisie.
  const [{ etat, envoi }, envoyer, enCours] = useActionState(
    async (precedent: { etat: EtatReservation; envoi: number }, donnees: FormData) => ({
      etat: await reserver(precedent.etat, donnees),
      envoi: precedent.envoi + 1,
    }),
    { etat: {} as EtatReservation, envoi: 0 },
  );
  const v = etat?.valeurs ?? { asso_id: assoActive };
  const liste = (nom: string, libelle: string, choix: Choix) => (
    <Select id={nom} name={nom} label={libelle} defaultValue={v[nom as keyof typeof v]}>
      {choix.map((c) => (
        <option key={c.id} value={c.id}>
          {c.nom}
        </option>
      ))}
    </Select>
  );

  return (
    <form key={envoi} action={envoyer} className="flex flex-col gap-4">
      <h2 className="text-2xl">Réserver</h2>
      {liste("lieu_id", "Lieu", lieux)}
      {liste("asso_id", "Association", assos)}
      <Input id="motif" name="motif" label="Motif" defaultValue={"motif" in v ? v.motif : ""} required maxLength={200} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input id="debut" name="debut" label="Début" type="datetime-local" defaultValue={"debut" in v ? v.debut : ""} required />
        <Input id="fin" name="fin" label="Fin" type="datetime-local" defaultValue={"fin" in v ? v.fin : ""} required />
      </div>
      {etat?.erreur && <Alerte ton="erreur">{etat.erreur}</Alerte>}
      <Button type="submit" disabled={enCours} className="self-start">Réserver le créneau</Button>
    </form>
  );
}
