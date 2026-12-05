"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui";
import { genererCompteRendu } from "./actions";

export function Notes({ reunionId, initiales, existe }: { reunionId: string; initiales: string; existe: boolean }) {
  const [etat, envoyer, enCours] = useActionState(genererCompteRendu.bind(null, reunionId), {});
  const [notes, setNotes] = useState(initiales);

  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Notes de réunion
        <textarea
          name="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={8}
          maxLength={12000}
          required
          className="w-full rounded-bouton border border-brun bg-papier px-3 py-2"
        />
      </label>
      {etat.erreur && <p role="alert" className="font-semibold text-terracotta">{etat.erreur}</p>}
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours ? "Rédaction…" : existe ? "Rédiger à nouveau" : "Rédiger le compte rendu"}
      </Button>
    </form>
  );
}
