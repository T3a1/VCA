const TONS = ["bg-moutarde text-brun", "bg-terracotta text-papier", "bg-sauge text-papier", "bg-sable text-brun"];

/** Initiales sur une pastille dont la couleur reste la même pour un même nom. */
export function Avatar({ nom, className = "size-9 text-sm" }: { nom: string; className?: string }) {
  const mots = nom.trim().split(/\s+/);
  const initiales = ((mots[0]?.[0] ?? "?") + (mots.length > 1 ? mots[mots.length - 1][0] : "")).toUpperCase();
  const ton = TONS[[...nom].reduce((s, c) => s + c.charCodeAt(0), 0) % TONS.length];
  return (
    <span
      role="img"
      aria-label={nom}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-trait font-semibold ${ton} ${className}`}
    >
      {initiales}
    </span>
  );
}
