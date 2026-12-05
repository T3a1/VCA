"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui";

/** Bouton de dépôt : indique que la lecture, le masquage et l'indexation sont en cours. */
export function BoutonEnvoi() {
  const { pending } = useFormStatus();
  return <Button disabled={pending}>{pending ? "Masquage en cours…" : "Envoyer"}</Button>;
}
