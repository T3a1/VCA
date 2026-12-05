import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { assosGerables } from "../donnees";
import { Formulaire } from "./Formulaire";

export default async function PageNouvelEvenement() {
  const assos = await assosGerables(await requireMember());
  if (assos.length === 0) redirect("/evenements");

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-4xl">
        Nouvel <span className="surligne">événement</span>
      </h1>
      <Formulaire assos={assos} />
    </div>
  );
}
