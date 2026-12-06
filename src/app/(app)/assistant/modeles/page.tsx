import { Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { historiqueDispo } from "../dispo";
import { ongletsAssistant } from "../onglets";
import { Modeles } from "./Modeles";

export default async function PageModeles() {
  const membre = await requireMember((await getAssoActive())?.id);
  return (
    <>
      <Titre icone="message" sousTitre="Un brouillon prêt à envoyer, rédigé à partir de l'historique de l'asso (tarifs, contacts, usages).">
        Modèles de courriers
      </Titre>
      <Onglets onglets={ongletsAssistant(membre.role, await historiqueDispo())} actif="/assistant/modeles" label="Sections de l'assistant" />
      <Modeles />
    </>
  );
}
