/** Barre d'avancement `valeur` sur `max` ; passe en terracotta au-delà du maximum. */
export function Progression({ valeur, max, label }: { valeur: number; max: number; label: string }) {
  const part = max > 0 ? Math.min(100, Math.max(0, (valeur / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(part)}
      className="h-3 overflow-hidden rounded-full border border-trait bg-papier"
    >
      <span
        className={`block h-full transition-[width] duration-500 motion-reduce:transition-none ${
          valeur > max ? "bg-terracotta" : "bg-sauge"
        }`}
        style={{ width: `${part}%` }}
      />
    </div>
  );
}
