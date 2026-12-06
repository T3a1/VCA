import { EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { POSTES, type ItemChecklist } from "../postes";
import { ONGLETS_PASSATION } from "../onglets";
import { Imprimer } from "./Imprimer";

export const metadata = { title: "Guide de passation" };

/** Page imprimable : le PDF est produit par la boîte d'impression du navigateur. */
export default async function ExportPassation() {
  const asso = await getAssoActive();
  const { assoId, role } = await requireMember(asso?.id);
  const autorise = role !== "membre";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("passations")
    .select("id, poste, checklist, fiche_poste, infos_a_transmettre")
    .eq("asso_id", assoId ?? "")
    .order("poste");
  if (error) throw new Error(`passations: ${error.message}`);
  const titre = `Guide de passation${asso ? ` — ${asso.nom}` : ""}`;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Titre icone="fleche" actions={autorise ? <Imprimer /> : undefined}>{titre}</Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation" label="Passation" />
      {/* Imprimable : la feuille d'impression masque <header> et <nav> (le titre du kit), le guide garde donc son propre titre. */}
      <h1 className="hidden text-4xl print:block">{titre}</h1>
      {!autorise && <EtatVide>Réservé au bureau et aux anciens.</EtatVide>}
      {autorise && data.length === 0 && <EtatVide>Aucune passation à exporter.</EtatVide>}
      {autorise &&
        data.map((p) => (
          <section key={p.id} className="flex flex-col gap-3 border-t border-trait pt-4">
            <h2 className="text-2xl text-terracotta">{POSTES[p.poste]?.label ?? p.poste}</h2>
            <ul>
              {(p.checklist as ItemChecklist[]).map((i) => (
                <li key={i.label}>
                  {i.fait ? "☑" : "☐"} {i.label}
                </li>
              ))}
            </ul>
            {p.fiche_poste && (
              <>
                <h3 className="text-xl">Fiche de poste</h3>
                <p className="whitespace-pre-wrap">{p.fiche_poste}</p>
              </>
            )}
            {p.infos_a_transmettre && (
              <>
                <h3 className="text-xl">À transmettre</h3>
                <p className="whitespace-pre-wrap">{p.infos_a_transmettre}</p>
              </>
            )}
          </section>
        ))}
    </div>
  );
}
