import Link from "next/link";
import { Badge, EtatVide, Icone, Onglets, Titre, type NomIcone } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import {
  anneesDisponibles,
  construireFrise,
  elementsAg,
  elementsDecisions,
  elementsEvenements,
  elementsJournal,
  elementsMandats,
  type ElementFrise,
  type TypeFrise,
} from "@/lib/frise";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { ONGLETS_PASSATION } from "../onglets";

const STYLES: Record<TypeFrise, { label: string; icone: NomIcone; pastille: string }> = {
  mandat: { label: "Mandat", icone: "personnes", pastille: "bg-moutarde text-brun" },
  ag: { label: "Assemblée générale", icone: "tampon", pastille: "bg-terracotta text-papier" },
  evenement: { label: "Événement", icone: "calendrier", pastille: "bg-sauge text-papier" },
  decision: { label: "Décision", icone: "livre", pastille: "bg-sable text-brun" },
  journal: { label: "Journal", icone: "bouclier", pastille: "bg-papier text-brun" },
};

const jourFr = (jour: string) => new Date(`${jour}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

export default async function Frise({ searchParams }: { searchParams: Promise<{ annee?: string }> }) {
  const { annee: demandee } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const supabase = await createClient();

  // Chaque source est facultative : une table pas encore migrée (ou refusée par la RLS) est ignorée.
  const elements: ElementFrise[] = [];
  if (m.assoId) {
    const id = m.assoId;
    const [mandats, ags, evenements, decisions, journal] = await Promise.all([
      supabase.from("mandats").select("id, poste, personne, debut, fin").eq("asso_id", id).limit(300),
      supabase.from("assemblees").select("id, tenue_le, lieu, decisions").eq("asso_id", id).limit(100),
      supabase.from("evenements").select("id, titre, debut, lieu").eq("asso_id", id).order("debut", { ascending: false }).limit(300),
      supabase.from("wiki_fiches").select("id, titre, contenu, created_at").eq("asso_id", id).eq("categorie", "decision").limit(200),
      supabase.from("journal").select("id, action, objet, created_at").eq("asso_id", id).order("created_at", { ascending: false }).limit(100),
    ]);
    const ok = <T,>(r: { data: T[] | null; error: { code?: string; message?: string } | null }): T[] => {
      if (schemaAbsent(r.error)) return [];
      if (r.error) throw new Error(`frise: ${r.error.message}`);
      return r.data ?? [];
    };
    elements.push(
      ...elementsMandats(ok(mandats)),
      ...elementsAg(ok(ags)),
      ...elementsEvenements(ok(evenements)),
      ...elementsDecisions(ok(decisions)),
      ...elementsJournal(ok(journal)),
    );
  }

  const annees = anneesDisponibles(elements);
  const annee = demandee && annees.includes(demandee) ? demandee : null;
  const groupes = construireFrise(elements, annee);
  const pill = (actif: boolean) => `shrink-0 rounded-bouton border px-3 py-1.5 font-semibold ${actif ? "border-trait bg-moutarde" : "border-trait/40 hover:bg-sable"}`;

  return (
    <>
      <Titre icone="horloge" sousTitre="Mandats, assemblées, événements, décisions et journal d'activité, année scolaire par année scolaire.">
        Frise de la mémoire
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation/frise" label="Passation" />

      {elements.length === 0 ? (
        <EtatVide
          action={
            <Link href="/mandats" className="font-semibold underline">
              Renseigner les mandats
            </Link>
          }
        >
          Rien à afficher pour l&apos;instant : ajoute des mandats, une assemblée générale ou des événements, et la frise se remplit toute seule.
        </EtatVide>
      ) : (
        <div className="flex max-w-3xl flex-col gap-6">
          <nav aria-label="Filtrer par année scolaire" className="flex gap-2 overflow-x-auto pb-1">
            <Link href="/passation/frise" aria-current={annee ? undefined : "true"} className={pill(!annee)}>
              Toutes les années
            </Link>
            {annees.map((a) => (
              <Link key={a} href={`/passation/frise?annee=${a}`} aria-current={a === annee ? "true" : undefined} className={pill(a === annee)}>
                {a}
              </Link>
            ))}
          </nav>

          <ul aria-label="Légende" className="flex flex-wrap gap-2">
            {(Object.keys(STYLES) as TypeFrise[]).map((t) => (
              <li key={t} className={`flex items-center gap-1.5 rounded-full border border-trait px-2.5 py-0.5 text-sm font-semibold ${STYLES[t].pastille}`}>
                <Icone nom={STYLES[t].icone} className="size-4" />
                {STYLES[t].label}
              </li>
            ))}
          </ul>

          {groupes.map((g) => (
            <section key={g.annee} aria-labelledby={`annee-${g.annee}`}>
              <h2 id={`annee-${g.annee}`} className="mb-3 text-2xl">
                <span className="surligne">Année {g.annee}</span> <Badge>{g.elements.length}</Badge>
              </h2>
              <ol className="ml-5 flex flex-col gap-4 border-l-2 border-trait pl-6">
                {g.elements.map((e) => {
                  const s = STYLES[e.type];
                  return (
                    <li key={`${e.type}-${e.id}`} className="relative">
                      <span className={`absolute -left-[3.2rem] top-0 flex size-9 items-center justify-center rounded-full border-2 border-trait ${s.pastille}`}>
                        <Icone nom={s.icone} className="size-5" />
                      </span>
                      <Link href={e.href} className="block rounded-carte border border-trait bg-papier px-4 py-3 shadow-carte hover:bg-sable">
                        <p className="text-sm font-semibold text-brun/70">
                          <time dateTime={e.date}>{jourFr(e.date)}</time> · {s.label}
                        </p>
                        <p className="font-semibold break-words">{e.titre}</p>
                        {e.detail && <p className="mt-1 text-sm break-words text-brun/80">{e.detail}</p>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
