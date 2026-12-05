// Logique pure : export CSV lisible par un tableur français.

/** Guillemets doublés ; un texte commençant comme une formule est neutralisé. */
const cellule = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

export const versCsv = (lignes: string[][]) =>
  "﻿" + lignes.map((l) => l.map(cellule).join(";")).join("\r\n") + "\r\n";
