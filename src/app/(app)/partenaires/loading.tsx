import { Squelette } from "@/components/ui";

/** Chargement dans le cadre du module : pas de second <main>, la mise en page est déjà là. */
export default function Chargement() {
  return (
    <div role="status" aria-busy="true" aria-label="Chargement" className="max-w-3xl space-y-4">
      <Squelette className="h-12 w-2/3" />
      {Array.from({ length: 4 }, (_, i) => (
        <Squelette key={i} className="h-20 w-full" />
      ))}
      <span className="sr-only">Chargement…</span>
    </div>
  );
}
