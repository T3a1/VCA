import { Squelette } from "@/components/ui";

/** Chargement du tableau de bord dans le cadre : titre, actions, puis deux blocs. */
export default function Chargement() {
  return (
    <div role="status" aria-busy="true" aria-label="Chargement" className="space-y-4">
      <Squelette className="h-12 w-2/3 max-w-xl" />
      <Squelette className="h-11 w-full max-w-2xl" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Squelette className="h-64 lg:col-span-2" />
        <Squelette className="h-64" />
      </div>
      <span className="sr-only">Chargement…</span>
    </div>
  );
}
