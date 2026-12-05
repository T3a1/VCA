/** « AG, Budget 2025, ag » -> ["ag", "budget 2025"] : minuscules, sans doublon, 10 au plus. */
export function lireEtiquettes(saisie: string): string[] {
  const mots = saisie
    .split(",")
    // Caractères réservés par les filtres PostgREST retirés.
    .map((m) => m.replace(/[{}()"\\]/g, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 30))
    .filter(Boolean);
  return [...new Set(mots)].slice(0, 10);
}
