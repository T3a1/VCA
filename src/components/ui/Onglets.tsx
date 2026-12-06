import Link from "next/link";
import { langue } from "@/i18n/serveur";
import { traduire } from "@/i18n";

/** Onglets par liens : l'onglet ouvert vient de l'URL, sans JavaScript. */
export async function Onglets({
  onglets,
  actif,
  label,
}: {
  onglets: { href: string; label: string }[];
  actif: string;
  label: string;
}) {
  const lang = await langue();
  return (
    <nav aria-label={traduire(label, lang)} className="mb-4 flex gap-2 overflow-x-auto border-b border-trait pb-2">
      {onglets.map((o) => (
        <Link
          key={o.href}
          href={o.href}
          aria-current={o.href === actif ? "page" : undefined}
          className={`shrink-0 rounded-bouton border px-3 py-1.5 font-semibold ${
            o.href === actif ? "border-trait bg-moutarde" : "border-transparent hover:bg-sable"
          }`}
        >
          {traduire(o.label, lang)}
        </Link>
      ))}
    </nav>
  );
}
