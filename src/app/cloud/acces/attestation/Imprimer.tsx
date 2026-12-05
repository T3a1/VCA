"use client";

import { Button } from "@/components/ui";

export function Imprimer() {
  return (
    <Button type="button" onClick={() => window.print()}>
      Imprimer ou enregistrer en PDF
    </Button>
  );
}
