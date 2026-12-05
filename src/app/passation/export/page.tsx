import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { POSTES, type ItemChecklist } from "../postes";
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

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href="/passation" className="font-semibold text-terracotta">
          ← Passation
        </Link>
        {autorise && <Imprimer />}
      </div>
      <h1 className="text-4xl">Guide de passation{asso ? ` — ${asso.nom}` : ""}</h1>
      {!autorise && <p>Réservé au bureau et aux anciens.</p>}
      {autorise && data.length === 0 && <p>Aucune passation à exporter.</p>}
      {autorise &&
        data.map((p) => (
          <section key={p.id} className="flex flex-col gap-3 border-t border-brun pt-4">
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
    </main>
  );
}
