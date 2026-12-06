/** Onglets d'un espace : annuaire, tableau de bord (admin d'espace seulement) et création d'une asso. */
export function ongletsEspace(slug: string, admin: boolean) {
  const onglets = [{ href: `/espaces/${slug}`, label: "Annuaire" }];
  if (admin) onglets.push({ href: `/espaces/${slug}/admin`, label: "Tableau de bord" });
  if (admin) onglets.push({ href: `/espaces/${slug}/federation`, label: "Fédération" });
  if (admin) onglets.push({ href: `/espaces/${slug}/stats`, label: "Statistiques" });
  onglets.push({ href: "/espaces/nouveau", label: "Démarrer une asso" });
  return onglets;
}
