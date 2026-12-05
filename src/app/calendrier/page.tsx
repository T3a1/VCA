import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { messageAlerte, motifConflit } from "@/lib/calendrier/conflits";
import { listerEvenements, type Evenement } from "../evenements/donnees";
import { chargerObligations, dateFr, delai } from "./obligations/donnees";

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

/** Jour de la soirée (avant 5 h, on est encore la veille). */
const soiree = (iso: string) => jourParis(new Date(Date.parse(iso) - 5 * 3_600_000));

/** Paires d'événements à venir qui se gênent, tous mois confondus. */
function conflitsAVenir(evenements: Evenement[]) {
  const futurs = evenements.filter((e) => Date.parse(e.fin) > Date.now());
  return futurs.flatMap((a, i) =>
    futurs.slice(i + 1).flatMap((b) => {
      const autre = { ...b, espace_id: "" };
      const motif = motifConflit(autre, new Date(a.debut), new Date(a.fin), a.lieu);
      return motif ? [{ a, b, motif, message: messageAlerte(autre, motif) }] : [];
    }),
  );
}

export default async function PageCalendrier({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const membre = await requireMember((await getAssoActive())?.id);
  const { mois: demande } = await searchParams;
  const aujourdhui = jourParis(new Date());
  const mois = /^\d{4}-(0[1-9]|1[0-2])$/.test(demande ?? "") ? demande! : aujourdhui.slice(0, 7);

  const evenements = await listerEvenements(membre.espaceId);
  const conflits = conflitsAVenir(evenements);
  const enConflit = new Set(conflits.flatMap((c) => [c.a.id, c.b.id]));
  const urgentes = (await chargerObligations(membre))
    .flatMap((asso) => asso.lignes.filter((l) => l.urgente).map((l) => ({ ...l, asso: asso.nom })))
    .sort((a, b) => a.date.localeCompare(b.date));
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
        <nav className="flex flex-wrap gap-2">
          <Link className={bouton} href="/calendrier/obligations">Obligations</Link>
          <Link className={bouton} href={`/calendrier?mois=${decalerMois(mois, -1)}`}>← Précédent</Link>
          <Link className={bouton} href="/calendrier">Aujourd’hui</Link>
          <Link className={bouton} href={`/calendrier?mois=${decalerMois(mois, 1)}`}>Suivant →</Link>
        </nav>
      </header>

      {conflits.length > 0 && (
        <div role="alert" className="flex flex-col gap-2 rounded-carte border-2 border-terracotta bg-papier p-4">
          <h2 className="text-2xl text-terracotta">Conflits à régler</h2>
          {conflits.map((c) => (
            <p key={c.a.id + c.b.id}>
              <strong>« {c.a.titre} » ({c.a.assos?.nom})</strong> — {c.message} ({c.b.assos?.nom}){" "}
              <Link className="font-semibold text-terracotta underline" href={`/calendrier?mois=${soiree(c.a.debut).slice(0, 7)}`}>
                Voir le mois
              </Link>
            </p>
          ))}
          <p className="text-sm">Ouvrez l’un des événements pour changer sa date ou son lieu.</p>
        </div>
      )}

      {urgentes.length > 0 && (
        <Card className="flex flex-col gap-2">
          <h2 className="text-2xl">Échéances proches</h2>
          {urgentes.slice(0, 5).map((u) => (
            <p key={u.asso + u.titre} className="flex flex-wrap items-center gap-2">
              <Badge ton="terracotta">{delai(u.reste)}</Badge>
              <span className="font-semibold">{u.titre}</span>
              <span className="text-sm">{u.asso} · {dateFr(u.date)}</span>
            </p>
          ))}
          <Link className="self-start font-semibold text-terracotta underline" href="/calendrier/obligations">
            Toutes les obligations
          </Link>
        </Card>
      )}

      <div className="flex flex-col gap-2 md:hidden">
        {evenements.filter((e) => soiree(e.debut).startsWith(mois)).map((e) => (
          <Link key={e.id} href={`/evenements/${e.id}`}>
            <Card className={`flex flex-col items-start gap-1 ${enConflit.has(e.id) ? "border-2 border-terracotta" : ""}`}>
              <Badge ton={ton(e.assos?.nom ?? "Asso")}>{e.assos?.nom ?? "Asso"}</Badge>
              <strong>{e.titre}</strong>
              <span className="text-sm">{dateFr(soiree(e.debut))} à {heure(e.debut)}{e.lieu ? ` · ${e.lieu}` : ""}</span>
              {enConflit.has(e.id) && <span className="font-semibold text-terracotta">⚠ En conflit</span>}
            </Card>
          </Link>
        ))}
        {!evenements.some((e) => soiree(e.debut).startsWith(mois)) && <p>Aucun événement ce mois-ci.</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        {nomsAssos.map((nom) => (
          <Badge key={nom} ton={ton(nom)}>{nom}</Badge>
        ))}
      </div>

      <div className="hidden grid-cols-7 border-l border-t border-brun bg-papier md:grid">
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
                  <Badge ton={ton(e.assos?.nom ?? "Asso")} className={`block truncate ${enConflit.has(e.id) ? "ring-2 ring-brun" : ""}`}>
                    {enConflit.has(e.id) && "⚠ "}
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
