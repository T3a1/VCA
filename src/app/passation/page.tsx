import { Cadre } from "@/app/accueil/Cadre";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getAssoActive } from "@/lib/espaces";
import Link from "next/link";
import { Passation, type PassationData } from "./Passation";
import { Demarrer } from "./Demarrer";


export default async function PagePassation() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const supabase = await createClient();
  const { data } = m.assoId
    ? await supabase.from("passations").select("id, poste, statut, checklist, entretien, fiche_poste, infos_a_transmettre").eq("asso_id", m.assoId).order("created_at", { ascending: false })
    : { data: [] };
  const passations = (data ?? []) as PassationData[];
  const peut = m.role === "bureau" || m.role === "ancien";
  return (
    <Cadre>
      <h1 className="mb-2 text-4xl">Passation{asso ? ` — ${asso.nom}` : ""}</h1>
      <p className="mb-3 text-brun/80">Checklist par poste, entretien guidé avec le sortant, fiche de poste.</p>
      <p className="mb-6 flex flex-wrap gap-4 font-semibold text-terracotta">
        {(m.role === "bureau" || m.role === "admin_espace") && <Link className="underline" href="/passation/cloture">Clôturer une passation</Link>}
        {m.role !== "membre" && <Link className="underline" href="/passation/export">Exporter le guide en PDF</Link>}
        <Link className="underline" href="/passation/manques">Voir ce qu'il manque</Link>
        <Link className="underline" href="/espaces">Changer d&apos;asso</Link>
      </p>
      {!peut ? (
        <p>Réservé au bureau et aux anciens.</p>
      ) : (
        <div className="flex max-w-3xl flex-col gap-6">
          <Demarrer />
          {passations.length === 0 && <p>Aucune passation en cours : choisissez un poste pour commencer.</p>}
          {passations.map((p) => <Passation key={p.id} p={p} />)}
        </div>
      )}
    </Cadre>
  );
}
