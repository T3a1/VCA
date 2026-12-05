// Logique pure : format iCalendar (RFC 5545) et lien Google Agenda.

export type EvenementIcal = {
  id: string;
  titre: string;
  description: string | null;
  lieu: string | null;
  debut: string;
  fin: string;
  assos: { nom: string } | null;
};

const horodatage = (iso: string | Date) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");

const echapper = (texte: string) =>
  texte.replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r\n|\r|\n/g, "\\n");

/** Lignes limitées à 75 octets, la suite commençant par une espace. */
function plier(ligne: string) {
  const morceaux = [""];
  let octets = 0;
  for (const c of ligne) {
    const taille = new TextEncoder().encode(c).length;
    if (octets + taille > 75) {
      morceaux.push(" ");
      octets = 1;
    }
    morceaux[morceaux.length - 1] += c;
    octets += taille;
  }
  return morceaux.join("\r\n");
}

const intitule = (e: EvenementIcal) => (e.assos ? `${e.titre} (${e.assos.nom})` : e.titre);

export function versIcal(evenements: EvenementIcal[], maintenant = new Date()) {
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Passation//Calendrier//FR",
    "CALSCALE:GREGORIAN",
    ...evenements.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.id}@passation`,
      `DTSTAMP:${horodatage(maintenant)}`,
      `DTSTART:${horodatage(e.debut)}`,
      `DTEND:${horodatage(e.fin)}`,
      `SUMMARY:${echapper(intitule(e))}`,
      ...(e.lieu ? [`LOCATION:${echapper(e.lieu)}`] : []),
      ...(e.description ? [`DESCRIPTION:${echapper(e.description)}`] : []),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return lignes.map(plier).join("\r\n") + "\r\n";
}

export function lienGoogle(e: EvenementIcal) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: intitule(e),
    dates: `${horodatage(e.debut)}/${horodatage(e.fin)}`,
    location: e.lieu ?? "",
    details: (e.description ?? "").slice(0, 1000),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
