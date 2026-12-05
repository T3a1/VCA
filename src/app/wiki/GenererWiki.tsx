"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui";
import { regenererWiki } from "./actions";

function Bouton() {
  const { pending } = useFormStatus();
  return (
    <Button variant="doux" disabled={pending}>
      {pending ? "Génération en cours… (≈30 s)" : "Générer depuis les documents"}
    </Button>
  );
}

export function GenererWiki() {
  return (
    <form action={regenererWiki}>
      <Bouton />
    </form>
  );
}
