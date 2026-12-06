import Link from "next/link";
import { Alerte, Card, EtatVide, Input, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { bilanTresorerie, compterTaches, libelleJour, periodeBilan } from "@/lib/passation/bilan";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { euros } from "../../tresorerie/montants";
import { ONGLETS_PASSATION } from "../onglets";
import { Imprimer } from "./Imprimer";

export const metadata = { title: "Bilan de mandat" };

type R<T> = { data: T[] | null; error: { code?: string; message: string } | null };
/** Table non migrée : null (section masquée) ; autre erreur : on la remonte. */
function lire<T>(r: R<T>, nom: string): T[] | null {
  if (r.error) {
    if (schemaAbsent(r.error)) return null;
    throw new Error(`bilan ${nom}: ${r.error.message}`);
  }
  return r.data ?? [];
}

const Chiffre = ({ valeur, label, note }: { valeur: string | number; label: string; note?: string }) => (
  <Card>
    <p className="font-titre text-3xl font-bold">{valeur}</p>
    <p className="font-semibold">{label}</p>
    {note && <p className="text-sm opacity-70">{note}</p>}
  </Card>
);

export default async function BilanMandat({ searchParams }: { searchParams: Promise<{ du?: string; au?: string }> }) {
  const sp = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const entete = (
    <div className="print:hidden">
      <Titre icone="fleche" sousTitre="Ce que l'équipe a accompli sur la période, en un coup d'œil, prêt à imprimer.">
        Bilan de mandat
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation/bilan" label="Passation" />
    </div>
  );
  if (!asso || !m.assoId || (m.role !== "bureau" && m.role !== "admin_espace")) {
    return (
      <>
        {entete}
        <EtatVide>Cette page est réservée au bureau : demande à un membre du bureau de te la partager.</EtatVide>
      </>
    );
  }

  const { du, au } = periodeBilan(sp.du, sp.au, new Date().toISOString().slice(0, 10));
  const fin = `${au}T23:59:59`;
  const supabase = await createClient();
  const [evts, taches, docs, buds, deps, membres] = await Promise.all([
    supabase.from("evenements").select("id, titre, debut").eq("asso_id", asso.id).gte("debut", du).lte("debut", fin).order("debut", { ascending: false }).limit(200),
    supabase.from("taches").select("statut").eq("asso_id", asso.id).gte("created_at", du).lte("created_at", fin).limit(2000),
    supabase.from("documents").select("titre, created_at").eq("asso_id", asso.id).gte("created_at", du).lte("created_at", fin).order("created_at", { ascending: false }).limit(500),
    supabase.from("budgets").select("montant_prevu").eq("asso_id", asso.id),
    supabase.from("depenses").select("montant").eq("asso_id", asso.id).gte("date_depense", du).lte("date_depense", au),
    supabase.from("membres").select("created_at").eq("asso_id", asso.id).gte("created_at", du).lte("created_at", fin).limit(2000),
  ]);
  const evenements = lire(evts as R<{ id: string; titre: string; debut: string }>, "evenements") ?? [];
  const listeTaches = lire(taches as R<{ statut: string }>, "taches");
  const documents = lire(docs as R<{ titre: string; created_at: string }>, "documents") ?? [];
  const budgets = lire(buds as R<{ montant_prevu: number }>, "budgets");
  const depenses = lire(deps as R<{ montant: number }>, "depenses");
  const adhesions = lire(membres as R<{ created_at: string }>, "membres") ?? [];

  let participants: number | null = null;
  if (evenements.length) {
    const ins = await supabase.from("inscriptions").select("id", { count: "exact", head: true }).in("evenement_id", evenements.map((e) => e.id));
    if (!ins.error) participants = ins.count ?? 0;
    else if (!schemaAbsent(ins.error)) throw new Error(`bilan inscriptions: ${ins.error.message}`);
  }

  const t = listeTaches && compterTaches(listeTaches.map((x) => x.statut));
  const treso = budgets && depenses ? bilanTresorerie(budgets, depenses) : null;
  const vide = !evenements.length && !documents.length && !adhesions.length && !t?.total && !depenses?.length;

  return (
    <div className="flex flex-col gap-4">
      {entete}
      <form method="get" className="flex flex-wrap items-end gap-3 print:hidden">
        <Input label="Du" type="date" name="du" defaultValue={du} required />
        <Input label="Au" type="date" name="au" defaultValue={au} required />
        <button className="rounded-bouton border border-trait bg-moutarde px-4 py-2 font-semibold" type="submit">
          Afficher
        </button>
      </form>
      {(sp.du || sp.au) && (sp.du !== du || sp.au !== au) && <Alerte ton="erreur">Période invalide : on affiche les 12 derniers mois.</Alerte>}

      <header>
        <h2 className="font-titre text-2xl font-bold">Bilan de mandat — {asso.nom}</h2>
        <p>
          Du {libelleJour(du)} au {libelleJour(au)}
        </p>
      </header>

      {vide ? (
        <EtatVide>Rien n&apos;a été enregistré sur cette période. Élargis les dates, ou commence par ajouter des événements, des tâches ou des documents.</EtatVide>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Chiffre valeur={evenements.length} label="Événements" note={participants === null ? undefined : `${participants} inscrit${participants > 1 ? "s" : ""}`} />
            {t && <Chiffre valeur={`${t.faites}/${t.total}`} label="Tâches terminées" note={`${t.ouvertes} encore ouverte${t.ouvertes > 1 ? "s" : ""}`} />}
            <Chiffre valeur={documents.length} label="Documents déposés" />
            <Chiffre valeur={adhesions.length} label="Nouveaux membres" />
          </div>

          {treso && (
            <Card>
              <h3 className="font-titre text-lg font-bold">Trésorerie</h3>
              <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div><dt className="text-sm opacity-70">Budgets prévus</dt><dd className="font-bold">{euros(treso.prevu)}</dd></div>
                <div><dt className="text-sm opacity-70">Dépenses de la période</dt><dd className="font-bold">{euros(treso.depense)}</dd></div>
                <div><dt className="text-sm opacity-70">Écart</dt><dd className={`font-bold ${treso.reste < 0 ? "text-terracotta" : ""}`}>{euros(treso.reste)}</dd></div>
              </dl>
              <p className="mt-2 text-sm opacity-70">
                Seules les dépenses sont suivies : pas d&apos;entrées enregistrées. <Link className="underline print:hidden" href="/tresorerie">Voir la trésorerie</Link>
              </p>
            </Card>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {evenements.length > 0 && (
              <Card>
                <h3 className="font-titre text-lg font-bold">Événements organisés</h3>
                <ul className="mt-2 flex flex-col gap-1">
                  {evenements.slice(0, 8).map((e) => (
                    <li key={e.id}>{libelleJour(e.debut)} · {e.titre}</li>
                  ))}
                </ul>
                {evenements.length > 8 && <p className="mt-1 text-sm opacity-70">et {evenements.length - 8} autres</p>}
              </Card>
            )}
            {documents.length > 0 && (
              <Card>
                <h3 className="font-titre text-lg font-bold">Documents déposés</h3>
                <ul className="mt-2 flex flex-col gap-1">
                  {documents.slice(0, 8).map((d, i) => (
                    <li key={i}>{libelleJour(d.created_at)} · {d.titre}</li>
                  ))}
                </ul>
                {documents.length > 8 && <p className="mt-1 text-sm opacity-70">et {documents.length - 8} autres</p>}
              </Card>
            )}
          </div>
        </>
      )}
      <div className="print:hidden">
        <Imprimer />
      </div>
    </div>
  );
}
