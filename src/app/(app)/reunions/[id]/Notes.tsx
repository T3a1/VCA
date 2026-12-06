"use client";

import { useActionState, useState } from "react";
import { Alerte, Button, ZoneTexte } from "@/components/ui";
import { genererCompteRendu } from "./actions";

export function Notes({ reunionId, initiales, existe }: { reunionId: string; initiales: string; existe: boolean }) {
  const [etat, envoyer, enCours] = useActionState(genererCompteRendu.bind(null, reunionId), {});
  const [notes, setNotes] = useState(initiales);

  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <ZoneTexte
        id="notes"
        label="Notes de réunion"
        name="notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={8}
        maxLength={12000}
        required
      />
      {etat.erreur && <Alerte ton="erreur">{etat.erreur}</Alerte>}
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours ? "Rédaction…" : existe ? "Rédiger à nouveau" : "Rédiger le compte rendu"}
      </Button>
    </form>
  );
}
