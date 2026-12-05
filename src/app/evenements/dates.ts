const FUSEAU = "Europe/Paris";

/** "2026-12-05T18:00" saisi en heure de Paris -> ISO UTC (null si invalide). */
export function parisVersIso(saisie: string): string | null {
  const naif = new Date(`${saisie}:00Z`);
  if (Number.isNaN(naif.getTime())) return null;
  const vuAParis = new Date(
    naif.toLocaleString("sv-SE", { timeZone: FUSEAU }).replace(" ", "T") + "Z",
  );
  return new Date(2 * naif.getTime() - vuAParis.getTime()).toISOString();
}

export function formaterPeriode(debut: string, fin: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: FUSEAU,
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).formatRange(new Date(debut), new Date(fin));
}

/** ISO -> valeur d'un champ datetime-local, en heure de Paris. */
export function isoVersParis(iso: string): string {
  return new Date(iso).toLocaleString("sv-SE", { timeZone: FUSEAU }).slice(0, 16).replace(" ", "T");
}
