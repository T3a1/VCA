import Link from "next/link";
import { Cadre } from "@/app/accueil/Cadre";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { Modeles } from "./Modeles";

export default async function PageModeles() {
  await requireMember((await getAssoActive())?.id);
  return (
    <Cadre>
      <Link href="/assistant" className="text-sm underline">← Assistant</Link>
      <h1 className="mt-2 mb-2 text-4xl">Modèles de courriers</h1>
      <p className="mb-6 text-brun/80">Un brouillon prêt à envoyer, rédigé à partir de l'historique de l'asso (tarifs, contacts, usages).</p>
      <Modeles />
    </Cadre>
  );
}
