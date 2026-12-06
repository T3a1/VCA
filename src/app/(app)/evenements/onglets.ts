/** Onglets d'une fiche événement. Inscriptions et page publique sont réservées à ceux qui gèrent l'événement. */
export function ongletsEvenement(id: string, gere: boolean) {
  return [
    { href: `/evenements/${id}`, label: "Détail" },
    ...(gere
      ? [
          { href: `/inscription/gestion/${id}`, label: "Inscriptions" },
          { href: `/agenda/gestion/${id}`, label: "Page publique" },
        ]
      : []),
    { href: `/evenements/${id}/bilan`, label: "Bilan" },
  ];
}
