export const TYPES_ESPACE = { ecole: "École", ville: "Ville", federation: "Fédération" } as const;
export const TYPES_ASSO = {
  etudiante: "Étudiante",
  sportive: "Sportive",
  quartier: "Quartier",
  culturelle: "Culturelle",
  caritative: "Caritative",
} as const;

export function enSlug(nom: string): string {
  return nom
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "");
}

/** Premier slug libre : nom, puis nom-2, nom-3… « nouveau » est pris par la route de création. */
export function slugLibre(nom: string, pris: string[], defaut: string): string {
  const base = enSlug(nom) || defaut;
  if (!pris.includes(base) && base !== "nouveau") return base;
  let n = 2;
  while (pris.includes(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
