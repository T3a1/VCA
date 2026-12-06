"use client";

import { Button } from "@/components/ui";

export function Imprimer() {
  return (
    <Button type="button" variant="secondaire" onClick={() => window.print()} className="print:hidden">
      Imprimer
    </Button>
  );
}
