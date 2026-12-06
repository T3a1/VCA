import Link from "next/link";

/** Onglets par liens : l'onglet ouvert vient de l'URL, sans JavaScript. */
export function Onglets({
  onglets,
  actif,
  label,
}: {
  onglets: { href: string; label: string }[];
  actif: string;
  label: string;
}) {
  return (
    <nav aria-label={label} className="mb-4 flex gap-2 overflow-x-auto border-b border-trait pb-2">
      {onglets.map((o) => (
        <Link
          key={o.href}
          href={o.href}
          aria-current={o.href === actif ? "page" : undefined}
          className={`shrink-0 rounded-bouton border px-3 py-1.5 font-semibold ${
            o.href === actif ? "border-trait bg-moutarde" : "border-transparent hover:bg-sable"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
