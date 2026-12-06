import { Card, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Modeles } from "./Modeles";

export default async function PageModeles() {
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const { role } = await requireMember(asso.id);
  if (role !== "bureau" && role !== "admin_espace")
    return <Card>Les modèles de documents sont réservés au bureau et aux administrateurs de l&apos;espace.</Card>;

  // Président actuel : mandat sans date de fin. Table absente ou vide : le champ reste à remplir.
  let president = "";
  const { data, error } = await (await createClient())
    .from("mandats")
    .select("poste, personne, fin")
    .eq("asso_id", asso.id)
    .is("fin", null)
    .ilike("poste", "président%")
    .limit(1);
  if (error && !schemaAbsent(error)) throw new Error(`mandats: ${error.message}`);
  president = data?.[0]?.personne ?? "";

  return (
    <>
      <div className="print:hidden">
        <Titre icone="livre" sousTitre="Six documents types à remplir, relire et imprimer. Rien n'est enregistré.">
          Modèles de documents
        </Titre>
      </div>
      <Modeles asso={asso.nom} president={president} />
    </>
  );
}
