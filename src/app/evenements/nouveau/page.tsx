import { redirect } from "next/navigation";
import { assosGerables, membreActif } from "../donnees";
import { Formulaire } from "./Formulaire";

export default async function PageNouvelEvenement() {
  const membre = await membreActif();
  const assos = await assosGerables(membre);
  if (assos.length === 0) redirect("/evenements");

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-4xl">
        Nouvel <span className="surligne">événement</span>
      </h1>
      <Formulaire assos={assos} initial={{ asso_id: membre.assoId ?? "" }} />
    </div>
  );
}
