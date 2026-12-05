// Logique pure : utilisable aussi côté client.

// Calendrier universitaire indicatif (démo « Campus Lille ») : à adapter chaque année.
export const PERIODES = [
  { nom: "Vacances de Noël", du: "2026-12-19", au: "2027-01-03" },
  { nom: "Partiels du 1er semestre", du: "2027-01-04", au: "2027-01-15" },
  { nom: "Vacances d’hiver", du: "2027-02-20", au: "2027-02-28" },
  { nom: "Vacances de printemps", du: "2027-04-17", au: "2027-05-02" },
  { nom: "Partiels du 2nd semestre", du: "2027-05-10", au: "2027-05-21" },
  { nom: "Vacances d’été", du: "2027-07-01", au: "2027-08-31" },
];

/** Période (partiels, vacances) contenant ce jour "AAAA-MM-JJ", sinon undefined. */
export const periode = (jour: string) => PERIODES.find((p) => jour >= p.du && jour <= p.au);

export type Event = {
  id: string;
  asso_id: string;
  espace_id: string;
  titre: string;
  lieu: string | null;
  debut: string;
  fin: string;
};

export type Motif = "lieu" | "soir";

const FUSEAU = "Europe/Paris";
const HEURE = 3_600_000;
const JOUR = 24 * HEURE;

const formatParis = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSEAU,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function parties(d: Date) {
  const p = Object.fromEntries(formatParis.formatToParts(d).map((x) => [x.type, x.value]));
  return { jour: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

/** Jour de la « soirée » : avant 5 h du matin, on est encore la veille. */
const soiree = (d: Date) => parties(new Date(d.getTime() - 5 * HEURE)).jour;

const normaliser = (lieu?: string | null) =>
  (lieu ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Pourquoi `e` gêne le créneau demandé, ou null. */
export function motifConflit(e: Event, debut: Date, fin: Date, lieu?: string | null): Motif | null {
  const d = new Date(e.debut);
  const chevauche = d < fin && new Date(e.fin) > debut;
  if (chevauche && normaliser(lieu) && normaliser(lieu) === normaliser(e.lieu)) return "lieu";
  return chevauche || soiree(d) === soiree(debut) ? "soir" : null;
}

/** Décale de `n` jours en gardant la même heure à Paris (changements d'heure compris). */
function decaler(d: Date, n: number) {
  const r = new Date(d.getTime() + n * JOUR);
  let ecart = parties(d).minutes - parties(r).minutes;
  if (ecart > 720) ecart -= 1440;
  if (ecart < -720) ecart += 1440;
  return new Date(r.getTime() + ecart * 60_000);
}

/**
 * Premier créneau libre après `debut`, hors partiels et vacances : même jour de semaine d'abord, sinon n'importe quel jour.
 * `events` doit couvrir les 8 semaines suivantes.
 */
export function suggererDate(events: Event[], debut: Date, fin: Date, lieu?: string | null) {
  const jours = [7, 14, 21, 28, 35, 42, 49, 56, ...Array.from({ length: 56 }, (_, i) => i + 1)];
  for (const n of jours) {
    const d = decaler(debut, n);
    const f = new Date(d.getTime() + (fin.getTime() - debut.getTime()));
    if (!periode(soiree(d)) && !events.some((e) => motifConflit(e, d, f, lieu))) return { debut: d, fin: f };
  }
  return null;
}

export function messageAlerte(e: Event, motif: Motif) {
  const quand = new Date(e.debut).toLocaleString("fr-FR", {
    timeZone: FUSEAU,
    dateStyle: "long",
    timeStyle: "short",
  });
  return motif === "lieu"
    ? `Lieu déjà pris : « ${e.titre} » (${e.lieu}), le ${quand}.`
    : `Même soir : « ${e.titre} », le ${quand}.`;
}
