import { redirect } from "next/navigation";
import { Titre } from "@/components/ui";
import { assosGerables, membreActif } from "../donnees";
import { Creation } from "./Creation";

export default async function PageNouvelEvenement() {
  const membre = await membreActif();
  const assos = await assosGerables(membre);
  if (assos.length === 0) redirect("/evenements");

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Titre icone="calendrier">Nouvel événement</Titre>
      <Creation assos={assos} initial={{ asso_id: membre.assoId ?? "" }} />
    </div>
  );
}
