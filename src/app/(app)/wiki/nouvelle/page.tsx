import Link from "next/link";
import { redirect } from "next/navigation";
import { Alerte, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { ongletsWiki } from "../onglets";
import { FormulaireFiche } from "./FormulaireFiche";

export default async function NouvelleFiche({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const membre = await requireMember((await getAssoActive())?.id);
  if (!["bureau", "ancien"].includes(membre.role)) redirect("/wiki");
  return (
    <>
      <Titre icone="livre" sousTitre="Pars d'un modèle de passation ou d'une page vide.">Nouvelle fiche</Titre>
      <Onglets onglets={ongletsWiki(membre.role)} actif="/wiki" label="Sections du wiki" />
      {erreur && <Alerte ton="erreur" className="mb-4">L&apos;enregistrement a échoué. Réessaie dans un instant.</Alerte>}
      <FormulaireFiche />
      <p className="mt-4"><Link href="/wiki" className="font-semibold underline">Retour au wiki</Link></p>
    </>
  );
}
