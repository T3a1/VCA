const JOUR = 86_400_000;

/** Jours restants avant une date `AAAA-MM-JJ` (négatif si dépassée). */
export function joursRestants(date: string, maintenant: Date): number {
  const aujourdhui = Date.parse(maintenant.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" }));
  return Math.round((Date.parse(date) - aujourdhui) / JOUR);
}

/** Un contrat est à signaler dès l'entrée dans son préavis. */
export const dansLePreavis = (echeance: string, preavis: number, maintenant: Date) =>
  joursRestants(echeance, maintenant) <= preavis;

/** Le plus pressé d'abord. */
export const parUrgence = <T extends { reste: number }>(liste: T[]) => [...liste].sort((a, b) => a.reste - b.reste);
