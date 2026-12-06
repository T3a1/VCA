import Link from "next/link";
import { Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive, getContexte } from "@/lib/espaces";
import { listerEvenements, type Evenement } from "../evenements/donnees";
import { Abonnement } from "./Abonnement";
import { conflitsAVenir } from "./avenir";
import { ONGLETS_CALENDRIER } from "./onglets";
import { chargerObligations, dateFr, delai } from "./obligations/donnees";

const FUSEAU = "Europe/Paris";
const TONS = ["terracotta", "moutarde", "sauge", "sable"] as const;
const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const VUES = { mois: "Mois", semaine: "Semaine", liste: "Liste" } as const;
type Vue = keyof typeof VUES;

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

const decalerJour = (jour: string, n: number) =>
  new Date(Date.parse(jour) + n * 86_400_000).toISOString().slice(0, 10);
const lundi = (jour: string) => decalerJour(jour, -((new Date(jour).getUTCDay() + 6) % 7));
const couvre = (e: Evenement, jour: string) =>
  jourParis(new Date(e.debut)) <= jour && jour <= jourParis(new Date(Date.parse(e.fin) - 5 * 3_600_000));

function Carte({ e, ton, conflit, avecDate }: { e: Evenement; ton: (typeof TONS)[number]; conflit: boolean; avecDate?: boolean }) {
  return (
    <Link href={`/evenements/${e.id}`}>
      <Card className={`flex flex-col items-start gap-1 ${avecDate ? "" : "p-3"} ${conflit ? "border-2 border-terracotta" : ""}`}>
        <Badge ton={ton}>{e.assos?.nom ?? "Asso"}</Badge>
        <strong className="max-w-full break-words">{e.titre}</strong>
        <span className="text-sm">
          {avecDate ? `${dateFr(soiree(e.debut))} à ` : ""}
          {heure(e.debut)}
          {e.lieu ? ` · ${e.lieu}` : ""}
        </span>
        {conflit && <span className="font-semibold text-terracotta">⚠ En conflit</span>}
      </Card>
    </Link>
  );
}

export default async function PageCalendrier({
  searchParams,
}: {
  searchParams: Promise<{ mois?: string; vue?: string; jour?: string; asso?: string }>;
}) {
  const membre = await requireMember((await getAssoActive())?.id);
  const params = await searchParams;
  const espaceSlug = (await getContexte()).espaces.find((e) => e.id === membre.espaceId)?.slug;
  const aujourdhui = jourParis(new Date());
  const mois = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.mois ?? "") ? params.mois! : aujourdhui.slice(0, 7);
  const vue: Vue = params.vue === "semaine" || params.vue === "liste" ? params.vue : "mois";
  const jourDemande = /^\d{4}-\d{2}-\d{2}$/.test(params.jour ?? "") && !Number.isNaN(Date.parse(params.jour!));
  const debutSemaine = lundi(jourDemande ? params.jour! : aujourdhui);

  const tous = await listerEvenements(membre.espaceId);
  const assos = [...new Map(tous.map((e) => [e.asso_id, e.assos?.nom ?? "Asso"]))].sort((a, b) => a[1].localeCompare(b[1]));
  const filtre = assos.some(([id]) => id === params.asso) ? params.asso! : "";
  const evenements = filtre ? tous.filter((e) => e.asso_id === filtre) : tous;
  // Les conflits se jugent sur tout l'espace : filtrer une asso ne doit pas les masquer.
  const conflits = conflitsAVenir(tous).filter((c) => !filtre || c.a.asso_id === filtre || c.b.asso_id === filtre);
  const enConflit = new Set(conflits.flatMap((c) => [c.a.id, c.b.id]));
  const urgentes = (await chargerObligations(membre))
    .flatMap((asso) => asso.lignes.filter((l) => l.urgente).map((l) => ({ ...l, asso: asso.nom })))
    .sort((a, b) => a.date.localeCompare(b.date));
  const nomsAssos = [...new Set(assos.map(([, nom]) => nom))];
  const ton = (nom: string) => TONS[nomsAssos.indexOf(nom) % TONS.length];

  const [annee, m] = mois.split("-").map(Number);
  const premier = new Date(Date.UTC(annee, m - 1, 1));
  const vides = (premier.getUTCDay() + 6) % 7;
  const nbJours = new Date(Date.UTC(annee, m, 0)).getUTCDate();
  const titre = premier.toLocaleDateString("fr-FR", { timeZone: "UTC", month: "long", year: "numeric" });
  const bouton = "rounded-bouton border border-trait bg-papier px-3 py-1 font-semibold";
  const actif = "rounded-bouton border border-trait bg-moutarde px-3 py-1 font-semibold";
  const lien = (changes: Record<string, string>) =>
    `/calendrier?${new URLSearchParams(
      Object.entries({ vue, mois, jour: debutSemaine, asso: filtre, ...changes }).filter(([, v]) => v),
    )}`;
  const semaine = Array.from({ length: 7 }, (_, i) => decalerJour(debutSemaine, i));
  const aVenir = evenements.filter((e) => Date.parse(e.fin) > Date.now());

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Titre
          icone="calendrier"
          sousTitre={vue === "mois" ? titre : vue === "semaine" ? `Semaine du ${dateFr(debutSemaine)}` : "À venir"}
          actions={
            <nav aria-label="Période" className="flex flex-wrap gap-2">
              <a className={bouton} href={`/calendrier/ical${filtre ? `?asso=${filtre}` : ""}`}>Exporter (.ics)</a>
              {vue !== "liste" && (
                <>
                  <Link className={bouton} href={lien(vue === "mois" ? { mois: decalerMois(mois, -1) } : { jour: decalerJour(debutSemaine, -7) })}>← Précédent</Link>
                  <Link className={bouton} href={lien({ mois: aujourdhui.slice(0, 7), jour: aujourdhui })}>Aujourd’hui</Link>
                  <Link className={bouton} href={lien(vue === "mois" ? { mois: decalerMois(mois, 1) } : { jour: decalerJour(debutSemaine, 7) })}>Suivant →</Link>
                </>
              )}
            </nav>
          }
        >
          Calendrier
        </Titre>
        <Onglets label="Calendrier" onglets={ONGLETS_CALENDRIER} actif="/calendrier" />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <nav aria-label="Vue" className="flex gap-2">
          {Object.entries(VUES).map(([cle, nom]) => (
            <Link key={cle} aria-current={cle === vue ? "page" : undefined} className={cle === vue ? actif : bouton} href={lien({ vue: cle })}>{nom}</Link>
          ))}
        </nav>
        <nav aria-label="Filtrer par asso" className="flex flex-wrap gap-2">
          <Link aria-current={filtre ? undefined : "page"} className={filtre ? bouton : actif} href={lien({ asso: "" })}>Toutes</Link>
          {assos.map(([id, nom]) => (
            <Link key={id} aria-current={id === filtre ? "page" : undefined} className={id === filtre ? actif : bouton} href={lien({ asso: id })}>{nom}</Link>
          ))}
        </nav>
      </div>

      {conflits.length > 0 && (
        <div role="alert" className="flex flex-col gap-2 rounded-carte border-2 border-terracotta bg-papier p-4">
          <h2 className="text-2xl text-terracotta">Conflits à régler</h2>
          {conflits.map((c) => (
            <p key={c.a.id + c.b.id}>
              <strong>« {c.a.titre} » ({c.a.assos?.nom})</strong> — {c.message} ({c.b.assos?.nom}){" "}
              <Link className="font-semibold text-terracotta underline" href={lien({ vue: "mois", mois: soiree(c.a.debut).slice(0, 7) })}>
                Voir le mois
              </Link>
            </p>
          ))}
          <p className="text-sm">Ouvre l’un des événements pour changer sa date ou son lieu.</p>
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

      {espaceSlug && <Abonnement espaceSlug={espaceSlug} />}

      {vue === "mois" && (
        <>
          <div className="flex flex-col gap-2 md:hidden">
            {evenements.filter((e) => soiree(e.debut).startsWith(mois)).map((e) => (
              <Carte key={e.id} e={e} ton={ton(e.assos?.nom ?? "Asso")} conflit={enConflit.has(e.id)} avecDate />
            ))}
            {!evenements.some((e) => soiree(e.debut).startsWith(mois)) && <EtatVide>Aucun événement ce mois-ci.</EtatVide>}
          </div>
      <div className="flex flex-wrap gap-2">
        {nomsAssos.map((nom) => (
          <Badge key={nom} ton={ton(nom)}>{nom}</Badge>
        ))}
      </div>

      <div className="hidden grid-cols-7 border-l border-t border-trait bg-papier md:grid">
        {JOURS.map((j) => (
          <div key={j} className="border-b border-r border-trait bg-sable p-2 font-titre uppercase">{j}</div>
        ))}
        {Array.from({ length: vides }, (_, i) => (
          <div key={`vide-${i}`} className="border-b border-r border-trait bg-fond" />
        ))}
        {Array.from({ length: nbJours }, (_, i) => {
          const jour = `${mois}-${String(i + 1).padStart(2, "0")}`;
          const duJour = evenements.filter((e) => couvre(e, jour));
          return (
            <div key={jour} className="flex min-h-24 min-w-0 flex-col gap-1 border-b border-r border-trait p-1">
              <span className={`self-start px-1 text-sm font-semibold ${jour === aujourdhui ? "rounded-full bg-moutarde" : ""}`}>
                {i + 1}
              </span>
              {duJour.map((e) => (
                <Link key={e.id} href={`/evenements/${e.id}`} title={`${e.titre}${e.lieu ? ` · ${e.lieu}` : ""}`}>
                  <Badge ton={ton(e.assos?.nom ?? "Asso")} className={`block truncate ${enConflit.has(e.id) ? "ring-2 ring-trait" : ""}`}>
                    {enConflit.has(e.id) && "⚠ "}
                    {heure(e.debut)} {e.titre}
                  </Badge>
                </Link>
              ))}
            </div>
          );
        })}
      </div>
        </>
      )}

      {vue === "semaine" && (
        <div className="grid gap-2 md:grid-cols-7">
          {semaine.map((jour, i) => {
            const duJour = evenements.filter((e) => couvre(e, jour));
            return (
              <section key={jour} className="flex min-w-0 flex-col gap-2">
                <h2 className={`rounded-bouton px-2 py-1 text-base ${jour === aujourdhui ? "bg-moutarde" : "bg-sable"}`}>
                  {JOURS[i]} {Number(jour.slice(8))}
                </h2>
                {duJour.map((e) => (
                  <Carte key={e.id} e={e} ton={ton(e.assos?.nom ?? "Asso")} conflit={enConflit.has(e.id)} />
                ))}
                {duJour.length === 0 && <p className="px-2 text-sm text-brun/70">—</p>}
              </section>
            );
          })}
        </div>
      )}

      {vue === "liste" && (
        <div className="flex max-w-2xl flex-col gap-2">
          {aVenir.map((e) => (
            <Carte key={e.id} e={e} ton={ton(e.assos?.nom ?? "Asso")} conflit={enConflit.has(e.id)} avecDate />
          ))}
          {aVenir.length === 0 && <EtatVide>Aucun événement à venir.</EtatVide>}
        </div>
      )}
    </div>
  );
}
