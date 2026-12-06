/** Onglets du wiki. La cohérence compare tous les documents : bureau et anciens seulement. */
export function ongletsWiki(role: string) {
  const onglets = [
    { href: "/wiki", label: "Fiches" },
    { href: "/wiki/decisions", label: "Décisions" },
  ];
  if (role === "bureau" || role === "ancien") onglets.push({ href: "/wiki/coherence", label: "Cohérence" });
  onglets.push({ href: "/wiki/export", label: "Export" });
  return onglets;
}
