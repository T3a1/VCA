/** Champ CSV : guillemets doublés, et apostrophe devant ce qu'un tableur lirait comme une formule. */
const champ = (valeur: string) =>
  `"${(/^[=+\-@\t\r]/.test(valeur) ? `'${valeur}` : valeur).replace(/"/g, '""')}"`;

/** Montant au format des tableurs français, négatifs compris. */
export const nombre = (montant: number | string) => Number(montant).toFixed(2).replace(".", ",");

/** CSV « ; » avec BOM pour qu'Excel lise les accents. Les nombres passent sans guillemets. */
export const versCsv = (lignes: (string | { montant: number | string })[][]) =>
  "﻿" +
  lignes.map((l) => l.map((v) => (typeof v === "string" ? champ(v) : nombre(v.montant))).join(";")).join("\r\n") +
  "\r\n";
