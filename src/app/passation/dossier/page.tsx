import Link from "next/link";
import { Badge, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { sansMarkdown } from "@/lib/texte";
import { POSTES } from "../postes";
import { ONGLETS_PASSATION } from "../onglets";
import { Imprimer } from "./Imprimer";

export const metadata = { title: "Dossier de passation" };

const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const jourFr = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

type Res<T> = { data: T[] | null; error: { code?: string; message?: string } | null };
/** Source facultative : table pas encore migrée ou refusée par la RLS = liste vide. */
const ok = <T,>(r: Res<T>): T[] => {
  if (schemaAbsent(r.error)) return [];
  if (r.error) throw new Error(`dossier: ${r.error.message}`);
  return r.data ?? [];
};

type Wiki = { id: string; titre: string; contenu: string; updated_at: string };
type Doc = { id: string; titre: string; created_at: string };
type Tache = { id: string; titre: string; echeance: string | null; statut: string };
type Evt = { id: string; titre: string; debut: string; lieu: string | null };
type Contrat = { id: string; intitule: string; fournisseur: string | null; echeance: string };
type Contact = { id: string; nom: string; categorie: string | null; contact_nom: string | null; email: string | null; telephone: string | null };

function Section({ titre, n, children }: { titre: string; n: number; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-trait pt-4">
      <h2 className="text-2xl">
        {titre} <Badge>{n}</Badge>
      </h2>
      {n === 0 ? <p className="text-brun/70">Rien à signaler.</p> : children}
    </section>
  );
}

export default async function DossierPassation({ searchParams }: { searchParams: Promise<{ poste?: string }> }) {
  const { poste: demande } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const supabase = await createClient();
  const id = m.assoId ?? "";

  const mandatsRes = (await supabase.from("mandats").select("poste").eq("asso_id", id).limit(300)) as Res<{ poste: string }>;
  const postes = [...new Set([...Object.values(POSTES).map((p) => p.label), ...ok(mandatsRes).map((x) => x.poste)])].sort((a, b) => a.localeCompare(b, "fr"));
  const poste = demande && postes.includes(demande) ? demande : null;
  const pill = (actif: boolean) => `shrink-0 rounded-bouton border px-3 py-1.5 font-semibold ${actif ? "border-trait bg-moutarde" : "border-trait/40 hover:bg-sable"}`;
  const entete = (
    <>
      <Titre icone="fleche" actions={
          poste ? (
            <span className="flex flex-wrap items-center gap-2">
              <Link href={`/passation/presentation?poste=${encodeURIComponent(poste)}`} className="inline-flex min-h-10 items-center rounded-bouton border border-trait bg-terracotta px-4 py-2 font-semibold text-papier shadow-carte hover:brightness-110">
                Présenter
              </Link>
              <Imprimer />
            </span>
          ) : undefined
        } sousTitre="Tout ce qu'un successeur doit savoir sur un poste, rassemblé sur une page à imprimer.">
        Dossier de passation
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation/dossier" label="Passation" />
      <nav aria-label="Choisir un poste" className="flex gap-2 overflow-x-auto pb-1 print:hidden">
        {postes.map((p) => (
          <Link key={p} href={`/passation/dossier?poste=${encodeURIComponent(p)}`} aria-current={p === poste ? "true" : undefined} className={pill(p === poste)}>
            {p}
          </Link>
        ))}
      </nav>
    </>
  );

  if (!poste) {
    return (
      <>
        {entete}
        <EtatVide>Choisis un poste ci-dessus : le dossier regroupe les pages du wiki, les documents, les tâches, les événements et les contacts utiles à son successeur.</EtatVide>
      </>
    );
  }

  // Un élément concerne le poste s'il le nomme (libellé ou identifiant), sans tenir compte des accents ni de la casse.
  const cle = Object.entries(POSTES).find(([, p]) => p.label === poste)?.[0];
  const termes = [norm(poste), ...(cle ? [norm(cle.replace("_", " "))] : [])];
  const parle = (...t: (string | null | undefined)[]) => termes.some((x) => norm(t.filter(Boolean).join(" ")).includes(x));
  const maintenant = new Date().toISOString();

  const [wikiR, docsR, tachesR, evtsR, contratsR, contactsR] = await Promise.all([
    supabase.from("wiki_fiches").select("id, titre, contenu, updated_at").eq("asso_id", id).order("updated_at", { ascending: false }).limit(300),
    supabase.from("documents").select("id, titre, created_at").eq("asso_id", id).order("created_at", { ascending: false }).limit(300),
    supabase.from("taches").select("id, titre, echeance, statut").eq("asso_id", id).neq("statut", "fait").order("echeance", { ascending: true, nullsFirst: false }).limit(200),
    supabase.from("evenements").select("id, titre, debut, lieu").eq("asso_id", id).gte("debut", maintenant).order("debut").limit(8),
    supabase.from("contrats").select("id, intitule, fournisseur, echeance").eq("asso_id", id).order("echeance").limit(50),
    supabase.from("partenaires").select("id, nom, categorie, contact_nom, email, telephone").eq("asso_id", id).order("nom").limit(100),
  ]);
  const wiki = ok(wikiR as Res<Wiki>).filter((f) => parle(f.titre, f.contenu)).slice(0, 15);
  const docs = ok(docsR as Res<Doc>).filter((d) => parle(d.titre)).slice(0, 10);
  const taches = ok(tachesR as Res<Tache>);
  const tachesPoste = taches.filter((t) => parle(t.titre));
  const tachesAffichees = (tachesPoste.length ? tachesPoste : taches).slice(0, 15);
  const evts = ok(evtsR as Res<Evt>);
  const contrats = ok(contratsR as Res<Contrat>);
  const contrats_ = contrats.filter((c) => parle(c.intitule, c.fournisseur));
  const contacts = ok(contactsR as Res<Contact>);
  const total = wiki.length + docs.length + tachesAffichees.length + evts.length + contrats_.length + contacts.length;
  const titre = `Dossier de passation : ${poste}${asso ? ` — ${asso.nom}` : ""}`;

  return (
    <>
      {entete}
      <h1 className="hidden text-4xl print:block">{titre}</h1>
      {total === 0 ? (
        <EtatVide
          action={
            <Link href="/wiki" className="font-semibold underline">
              Ouvrir le wiki
            </Link>
          }
        >
          Rien à transmettre pour {poste} pour l&apos;instant : rédige une fiche wiki, dépose des documents ou crée des tâches qui mentionnent ce poste, et le dossier se remplit tout seul.
        </EtatVide>
      ) : (
        <div className="flex max-w-3xl flex-col gap-6">
          <Section titre="Pages du wiki" n={wiki.length}>
            <ul className="flex flex-col gap-2">
              {wiki.map((f) => (
                <li key={f.id}>
                  <Link href={`/wiki/${f.id}`} className="font-semibold underline">
                    {f.titre}
                  </Link>
                  <p className="text-sm break-words text-brun/80">{sansMarkdown(f.contenu).slice(0, 160)}</p>
                </li>
              ))}
            </ul>
          </Section>
          <Section titre="Documents récents" n={docs.length}>
            <ul className="flex flex-col gap-1">
              {docs.map((d) => (
                <li key={d.id}>
                  <Link href={`/cloud?doc=${d.id}`} className="font-semibold underline">
                    {d.titre}
                  </Link>{" "}
                  <span className="text-sm text-brun/70">{jourFr(d.created_at)}</span>
                </li>
              ))}
            </ul>
          </Section>
          <Section titre={tachesPoste.length ? "Tâches du poste" : "Tâches en cours"} n={tachesAffichees.length}>
            <ul className="flex flex-col gap-1">
              {tachesAffichees.map((t) => (
                <li key={t.id}>
                  {t.titre} <span className="text-sm text-brun/70">{t.statut === "en_cours" ? "en cours" : "à faire"}{t.echeance ? ` · pour le ${jourFr(`${t.echeance}T12:00:00Z`)}` : ""}</span>
                </li>
              ))}
            </ul>
          </Section>
          <Section titre="Prochains événements" n={evts.length}>
            <ul className="flex flex-col gap-1">
              {evts.map((e) => (
                <li key={e.id}>
                  <Link href={`/evenements/${e.id}`} className="font-semibold underline">
                    {e.titre}
                  </Link>{" "}
                  <span className="text-sm text-brun/70">{jourFr(e.debut)}{e.lieu ? ` · ${e.lieu}` : ""}</span>
                </li>
              ))}
            </ul>
          </Section>
          <Section titre="Contrats" n={contrats_.length}>
            <ul className="flex flex-col gap-1">
              {contrats_.map((c) => (
                <li key={c.id}>
                  {c.intitule} <span className="text-sm text-brun/70">{c.fournisseur ? `${c.fournisseur} · ` : ""}échéance {jourFr(`${c.echeance}T12:00:00Z`)}</span>
                </li>
              ))}
            </ul>
          </Section>
          <Section titre="Contacts et partenaires" n={contacts.length}>
            <ul className="flex flex-col gap-1">
              {contacts.map((c) => (
                <li key={c.id}>
                  <span className="font-semibold">{c.nom}</span>{" "}
                  <span className="text-sm break-words text-brun/70">{[c.categorie, c.contact_nom, c.email, c.telephone].filter(Boolean).join(" · ")}</span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}
    </>
  );
}
