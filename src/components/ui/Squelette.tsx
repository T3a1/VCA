/** Bloc gris pulsant qui garde la place du contenu en cours de chargement. */
export function Squelette({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-bouton bg-sable/60 motion-reduce:animate-none ${className}`} />;
}

/** Page en chargement : titre et cartes, annoncée une seule fois aux lecteurs d'écran. */
export function SqueletteListe({ lignes = 4 }: { lignes?: number }) {
  return (
    <main role="status" aria-busy="true" aria-label="Chargement" className="mx-auto max-w-3xl space-y-4 p-4 md:p-8">
      <Squelette className="h-10 w-2/3" />
      {Array.from({ length: lignes }, (_, i) => (
        <Squelette key={i} className="h-20 w-full" />
      ))}
      <span className="sr-only">Chargement…</span>
    </main>
  );
}
