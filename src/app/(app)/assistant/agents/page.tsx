import { Onglets, Titre, EtatVide } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { historiqueDispo } from "../dispo";
import { ongletsAssistant } from "../onglets";
import { Agents } from "./Agents";

export default async function PageAgents() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const permis = !!asso && (m.role === "bureau" || m.role === "admin_espace");
  const depuis = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { data } = permis
    ? await (await createClient()).from("evenements").select("id, titre, debut").eq("asso_id", asso.id).gte("debut", depuis).order("debut").limit(30)
    : { data: [] };
  return (
    <>
      <Titre icone="message" sousTitre="Un agent par poste prépare le travail ; tu relis, puis tu confirmes.">
        Agents
      </Titre>
      <Onglets onglets={ongletsAssistant(m.role, await historiqueDispo())} actif="/assistant/agents" label="Sections de l'assistant" />
      {!permis ? (
        <EtatVide>Les agents sont réservés au bureau.</EtatVide>
      ) : !data?.length ? (
        <EtatVide>Crée d&apos;abord un événement : les agents travaillent à partir de lui.</EtatVide>
      ) : (
        <Agents evenements={data.map((e) => ({ id: e.id, titre: e.titre, debut: e.debut }))} />
      )}
    </>
  );
}
