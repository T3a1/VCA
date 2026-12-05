export type Ligne = { nom: string; email: string; cotisation: number; payee: boolean };

/** CSV « nom;email;cotisation;payée » (séparateur ; ou ,). En-tête et lignes invalides comptées à part. */
export function lireCsv(texte: string) {
  const lignes = new Map<string, Ligne>();
  let ignorees = 0;
  for (const [i, brute] of texte.replace(/^﻿/, "").split(/\r?\n/).entries()) {
    if (!brute.trim()) continue;
    const [nom = "", email = "", montant = "", payee = ""] = brute.split(brute.includes(";") ? ";" : ",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const cotisation = Number(montant.replace(",", ".").replace("€", "") || 0);
    if (!nom || !/^[^\s@]+@[^\s@]+$/.test(email) || !(cotisation >= 0 && cotisation < 100000)) {
      if (i > 0) ignorees++;
      continue;
    }
    lignes.set(email.toLowerCase(), { nom: nom.slice(0, 120), email: email.toLowerCase(), cotisation, payee: /^(oui|true|1|x|payée?)$/i.test(payee) });
  }
  return { lignes: [...lignes.values()], ignorees };
}
