import { AppLayout } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Passation, type PassationData } from "./Passation";
import { LIENS } from "@/app/wiki/liens";
import { Demarrer } from "./Demarrer";


export default async function PagePassation() {
  const m = await requireMember();
  const supabase = await createClient();
  const { data } = m.assoId
    ? await supabase.from("passations").select("id, poste, checklist, entretien, fiche_poste, infos_a_transmettre").eq("asso_id", m.assoId).order("created_at", { ascending: false })
    : { data: [] };
  const passations = (data ?? []) as PassationData[];
  const peut = m.role === "bureau" || m.role === "ancien";
  return (
    <AppLayout liens={LIENS}>
      <h1 className="mb-2 text-4xl">Passation</h1>
      <p className="mb-6 text-brun/80">Checklist par poste, entretien guidé avec le sortant, fiche de poste. <a className="underline" href="/passation/cloture">Clôturer une passation</a> · <a className="underline" href="/passation/export">Exporter le guide en PDF</a></p>
      {!peut ? (
        <p>Réservé au bureau et aux anciens.</p>
      ) : (
        <div className="flex max-w-3xl flex-col gap-6">
          <Demarrer />
          {passations.map((p) => <Passation key={p.id} p={p} />)}
        </div>
      )}
    </AppLayout>
  );
}
