import Link from "next/link";
import { Badge } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { listerEvenements } from "../evenements/donnees";

const FUSEAU = "Europe/Paris";
const TONS = ["terracotta", "moutarde", "sauge", "sable"] as const;
const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

/** "AAAA-MM-JJ" à l'heure de Paris. */
const jourParis = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: FUSEAU });
const heure = (iso: string) =>
  new Date(iso).toLocaleTimeString("fr-FR", { timeZone: FUSEAU, hour: "2-digit", minute: "2-digit" });

function decalerMois(mois: string, n: number) {
  const [a, m] = mois.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
}

export default async function PageCalendrier({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const membre = await requireMember();
  const { mois: demande } = await searchParams;
  const aujourdhui = jourParis(new Date());
  const mois = /^\d{4}-(0[1-9]|1[0-2])$/.test(demande ?? "") ? demande! : aujourdhui.slice(0, 7);

  const evenements = await listerEvenements(membre.espaceId);
  const nomsAssos = [...new Set(evenements.map((e) => e.assos?.nom ?? "Asso"))].sort();
  const ton = (nom: string) => TONS[nomsAssos.indexOf(nom) % TONS.length];

  const [annee, m] = mois.split("-").map(Number);
  const premier = new Date(Date.UTC(annee, m - 1, 1));
  const vides = (premier.getUTCDay() + 6) % 7;
  const nbJours = new Date(Date.UTC(annee, m, 0)).getUTCDate();
  const titre = premier.toLocaleDateString("fr-FR", { timeZone: "UTC", month: "long", year: "numeric" });
  const bouton = "rounded-bouton border border-brun bg-papier px-3 py-1 font-semibold";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">
          <span className="surligne">Calendrier</span> {titre}
        </h1>
        <nav className="flex gap-2">
          <Link className={bouton} href="/calendrier/obligations">Obligations</Link>
          <Link className={bouton} href={`/calendrier?mois=${decalerMois(mois, -1)}`}>← Précédent</Link>
          <Link className={bouton} href="/calendrier">Aujourd’hui</Link>
          <Link className={bouton} href={`/calendrier?mois=${decalerMois(mois, 1)}`}>Suivant →</Link>
        </nav>
      </header>

      <div className="flex flex-wrap gap-2">
        {nomsAssos.map((nom) => (
          <Badge key={nom} ton={ton(nom)}>{nom}</Badge>
        ))}
      </div>

      <div className="grid grid-cols-7 border-l border-t border-brun bg-papier">
        {JOURS.map((j) => (
          <div key={j} className="border-b border-r border-brun bg-sable p-2 font-titre uppercase">{j}</div>
        ))}
        {Array.from({ length: vides }, (_, i) => (
          <div key={`vide-${i}`} className="border-b border-r border-brun bg-fond" />
        ))}
        {Array.from({ length: nbJours }, (_, i) => {
          const jour = `${mois}-${String(i + 1).padStart(2, "0")}`;
          const duJour = evenements.filter(
            (e) => jourParis(new Date(e.debut)) <= jour && jour <= jourParis(new Date(Date.parse(e.fin) - 5 * 3_600_000)),
          );
          return (
            <div key={jour} className="flex min-h-24 min-w-0 flex-col gap-1 border-b border-r border-brun p-1">
              <span className={`self-start px-1 text-sm font-semibold ${jour === aujourdhui ? "rounded-full bg-moutarde" : ""}`}>
                {i + 1}
              </span>
              {duJour.map((e) => (
                <Link key={e.id} href={`/evenements/${e.id}`} title={`${e.titre}${e.lieu ? ` · ${e.lieu}` : ""}`}>
                  <Badge ton={ton(e.assos?.nom ?? "Asso")} className="block truncate">
                    {heure(e.debut)} {e.titre}
                  </Badge>
                </Link>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
