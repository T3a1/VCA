"use client";

import { Button } from "@/components/ui";

export function Imprimer() {
  return <Button onClick={() => window.print()}>Enregistrer en PDF</Button>;
}
