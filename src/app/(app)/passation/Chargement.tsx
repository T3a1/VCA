import { Squelette } from "@/components/ui";

/** Squelette de page de module, sans <main> : le cadre en fournit déjà un. */
export function Chargement() {
  return (
    <div role="status" aria-busy="true" aria-label="Chargement" className="flex max-w-3xl flex-col gap-4">
      <Squelette className="h-12 w-2/3" />
      <Squelette className="h-10 w-full" />
      <Squelette className="h-24 w-full" />
      <Squelette className="h-24 w-full" />
      <span className="sr-only">Chargement…</span>
    </div>
  );
}
