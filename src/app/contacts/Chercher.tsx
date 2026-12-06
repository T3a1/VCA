"use client";

import { useActionState } from "react";
import { Alerte, Envoyer } from "@/components/ui";
import { chercherContacts, type Retour } from "./actions";

export function Chercher({ assoId }: { assoId: string }) {
  const [retour, action] = useActionState<Retour, FormData>(chercherContacts, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="asso" value={assoId} />
      <div>
        <Envoyer enCours="Lecture des documents…">Chercher dans les documents</Envoyer>
      </div>
      {retour && <Alerte ton={retour.ok ? "succes" : "erreur"}>{retour.message}</Alerte>}
    </form>
  );
}
