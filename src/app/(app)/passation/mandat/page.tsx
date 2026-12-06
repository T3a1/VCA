import Link from "next/link";
import { Badge, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { ONGLETS_PASSATION } from "../onglets";
import { Imprimer } from "./Imprimer";

export const metadata = { title: "Passation de mandat" };

const jourFr = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

type Res<T> = { data: T[] | null; error: { code?: string; message?: string } | null };
/** Source facultative : table pas encore migrée ou refusée par la RLS = liste vide. */
const ok = <T,>(r: Res<T>): T[] => {
  if (schemaAbsent(r.error)) return [];
  if (r.error) throw new Error(`mandat: ${r.error.message}`);
  return r.data ?? [];
};

type Sortant = { user_id: string; poste: string | null; role: string; profiles: { nom: string } | { nom: string }[] | null };
type Tache = { id: string; titre: string; echeance: string | null; statut: string };
type Doc = { id: string; titre: string; created_at: string };
type Evt = { id: string; titre: string; debut: string; lieu: string | null };

const nomDe = (s: Sortant) => {
  const p = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
  return p?.nom?.trim() || "Membre sans nom";
};

function Section({ titre, n, children, vide }: { titre: string; n: number; children: React.ReactNode; vide?: string }) {
  return (
    <section className="flex flex-col gap-2 border-t border-trait pt-4">
      <h2 className="text-2xl">
        {titre} <Badge>{n}</Badge>
      </h2>
      {n === 0 ? <p className="text-brun/70">{vide ?? "Rien à signaler."}</p> : children}
    </section>
  );
}

export default async function PassationMandat({ searchParams }: { searchParams: Promise<{ membre?: string }> }) {
  const { membre: demande } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const entete = (actions?: React.ReactNode) => (
    <>
      <Titre icone="fleche" actions={actions} sousTitre="Prépare le départ d'un membre du bureau : tout ce qu'il laisse derrière lui, sur une fiche à imprimer.">
        Passation de mandat
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation/mandat" label="Passation" />
    </>
  );

  if (!m.assoId || (m.role !== "bureau" && m.role !== "admin_espace")) {
    return (
      <>
        {entete()}
        <EtatVide>Cette page est réservée au bureau : demande à un membre du bureau de préparer le départ.</EtatVide>
      </>
    );
  }

  const supabase = await createClient();
  const id = m.assoId;
  const membresR = (await supabase.from("membres").select("user_id, poste, role, profiles(nom)").eq("asso_id", id).eq("role", "bureau").limit(100)) as unknown as Res<Sortant>;
  const sortants = ok(membresR);
  const sortant = sortants.find((s) => s.user_id === demande) ?? null;
  const pill = (actif: boolean) => `shrink-0 rounded-bouton border px-3 py-1.5 font-semibold ${actif ? "border-trait bg-moutarde" : "border-trait/40 hover:bg-sable"}`;
  const choix = (
    <nav aria-label="Choisir le poste sortant" className="flex gap-2 overflow-x-auto pb-1 print:hidden">
      {sortants.map((s) => (
        <Link key={s.user_id} href={`/passation/mandat?membre=${s.user_id}`} aria-current={s.user_id === sortant?.user_id ? "true" : undefined} className={pill(s.user_id === sortant?.user_id)}>
          {s.poste ?? "Sans poste"} · {nomDe(s)}
        </Link>
      ))}
    </nav>
  );

  if (sortants.length === 0) {
    return (
      <>
        {entete()}
        <EtatVide>Aucun membre du bureau trouvé pour l&apos;instant.</EtatVide>
      </>
    );
  }
  if (!sortant) {
    return (
      <>
        {entete()}
        {choix}
        <EtatVide>Choisis le poste sortant ci-dessus : tu verras ses tâches ouvertes, les documents qu&apos;il a déposés et les événements qu&apos;il a créés.</EtatVide>
      </>
    );
  }

  const u = sortant.user_id;
  const [tachesR, docsR, evtsR] = await Promise.all([
    supabase.from("taches").select("id, titre, echeance, statut").eq("asso_id", id).eq("responsable_id", u).neq("statut", "fait").order("echeance", { ascending: true, nullsFirst: false }).limit(100),
    supabase.from("documents").select("id, titre, created_at").eq("asso_id", id).eq("uploaded_by", u).order("created_at", { ascending: false }).limit(100),
    supabase.from("evenements").select("id, titre, debut, lieu").eq("asso_id", id).eq("created_by", u).order("debut", { ascending: false }).limit(100),
  ]);
  const taches = ok(tachesR as Res<Tache>);
  const docs = ok(docsR as Res<Doc>);
  const evts = ok(evtsR as Res<Evt>);
  const titre = `Fiche de départ : ${sortant.poste ?? "Sans poste"} (${nomDe(sortant)})${asso ? ` — ${asso.nom}` : ""}`;

  return (
    <>
      {entete(<Imprimer />)}
      {choix}
      <h1 className="hidden text-4xl print:block">{titre}</h1>
      <div className="flex max-w-3xl flex-col gap-6">
        <p className="text-brun/80 print:hidden">
          Voici ce que {nomDe(sortant)} laisse derrière lui. Passe chaque tâche à son successeur, vérifie les documents, puis imprime la fiche pour la remettre au nouveau bureau.
        </p>
        <Section titre="Tâches ouvertes" n={taches.length} vide="Aucune tâche ouverte ne lui est assignée.">
          <ul className="flex flex-col gap-1">
            {taches.map((t) => (
              <li key={t.id}>
                {t.titre} <span className="text-sm text-brun/70">{t.statut === "en_cours" ? "en cours" : "à faire"}{t.echeance ? ` · pour le ${jourFr(`${t.echeance}T12:00:00Z`)}` : ""}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section titre="Documents déposés" n={docs.length}>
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
        <Section titre="Événements créés" n={evts.length}>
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
        <p className="text-sm text-brun/70">Les contrats et les partenaires n&apos;ont pas de référent enregistré : liste-les à la main avec le dossier de passation du poste.</p>
      </div>
    </>
  );
}
