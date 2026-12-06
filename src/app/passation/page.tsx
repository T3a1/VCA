import Link from "next/link";
import { EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getAssoActive } from "@/lib/espaces";
import { Passation, type PassationData } from "./Passation";
import { Demarrer } from "./Demarrer";
import { ONGLETS_PASSATION } from "./onglets";
import { Preparation } from "./Preparation";
import { POSTES } from "./postes";
import { calculerPreparation, type Preparation as Prep } from "@/lib/passation/preparation";
import { finsDeMandat } from "@/lib/passation/fins-mandat";
import { schemaAbsent } from "@/lib/supabase/absent";

type Client = Awaited<ReturnType<typeof createClient>>;
type Res = { data: Record<string, unknown>[] | null; error: { code?: string } | null };

/** Lecture seule ; une table absente ou illisible compte comme vide. */
async function lire(supabase: Client, assoId: string): Promise<Prep> {
  const ilYaUnAn = new Date(Date.now() - 365 * 864e5).toISOString();
  const [dossiers, wiki, docs, obligations, taches, acces, bureau] = await Promise.all([
    supabase.from("dossiers").select("poste").eq("asso_id", assoId).not("poste", "is", null),
    supabase.from("wiki_fiches").select("titre").eq("asso_id", assoId),
    supabase.from("documents").select("id", { count: "exact", head: true }).eq("asso_id", assoId).gte("created_at", ilYaUnAn),
    supabase.from("obligations_asso").select("echeance, fait").eq("asso_id", assoId),
    supabase.from("taches").select("responsable_id, statut").eq("asso_id", assoId),
    supabase.from("acces").select("detenteur_id, transfere_a").eq("asso_id", assoId),
    supabase.from("membres").select("user_id").eq("asso_id", assoId).eq("role", "bureau"),
  ]);
  const ok = (r: Res) => (r.error && schemaAbsent(r.error) ? [] : r.data ?? []);
  const auBureau = new Set(ok(bureau).map((m) => String(m.user_id)));
  return calculerPreparation({
    postes: Object.entries(POSTES).map(([cle, v]) => ({ cle, label: v.label })),
    postesAvecDossier: ok(dossiers).map((d) => String(d.poste)),
    titresWiki: ok(wiki).map((w) => String(w.titre)),
    documentsRecents: docs.count ?? 0,
    obligations: ok(obligations).map((o) => ({ echeance: String(o.echeance), fait: !!o.fait })),
    taches: ok(taches).map((t) => ({ responsable: !!t.responsable_id, fait: t.statut === "fait" })),
    acces: {
      total: ok(acces).length,
      sansRepreneur: ok(acces).filter((a) => !auBureau.has(String(a.transfere_a ?? a.detenteur_id))).length,
    },
    aujourdhui: new Date().toISOString().slice(0, 10),
  });
}

const LIEN = "rounded-bouton border border-trait bg-papier px-4 py-2 font-semibold hover:bg-sable";

export default async function PagePassation() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const supabase = await createClient();
  const { data } = m.assoId
    ? await supabase.from("passations").select("id, poste, statut, checklist, entretien, fiche_poste, infos_a_transmettre").eq("asso_id", m.assoId).order("created_at", { ascending: false })
    : { data: [] };
  const passations = (data ?? []) as PassationData[];
  const peut = m.role === "bureau" || m.role === "ancien";
  const prep = m.assoId && peut ? await lire(supabase, m.assoId) : null;
  // Mandats qui se terminent bientôt (table absente = rien à signaler).
  const mandats = m.assoId && peut ? await supabase.from("mandats").select("poste, personne, fin").eq("asso_id", m.assoId) : null;
  const fins =
    mandats && !mandats.error
      ? finsDeMandat(mandats.data ?? [], new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" })).filter((f) => !f.vacant)
      : [];
  return (
    <>
      <Titre
        icone="fleche"
        sousTitre="Checklist par poste, entretien guidé avec le sortant, fiche de poste."
        actions={m.role !== "membre" ? <Link className={LIEN} href="/passation/export">Exporter le guide en PDF</Link> : undefined}
      >
        Passation
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation" label="Passation" />
      {!peut ? (
        <EtatVide>Réservé au bureau et aux anciens.</EtatVide>
      ) : (
        <div className="flex max-w-3xl flex-col gap-6">
          {prep && <Preparation prep={prep} finMandat={fins[0]?.reste} />}
          <Demarrer />
          {passations.length === 0 && <EtatVide>Aucune passation en cours : choisis un poste pour commencer.</EtatVide>}
          {passations.map((p) => <Passation key={p.id} p={p} />)}
        </div>
      )}
    </>
  );
}
