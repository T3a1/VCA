import { Onglets, Titre } from "@/components/ui";
import { chargerContexte } from "@/lib/assistant/contexte";
import { suggestions } from "@/lib/assistant/suggestions";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { Chat } from "./Chat";
import { historiqueDispo } from "./dispo";
import type { EchangeSauve } from "./historique";
import { ongletsAssistant } from "./onglets";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Assistant({ searchParams }: { searchParams: Promise<{ q?: string; conv?: string }> }) {
  const { q, conv } = await searchParams;
  const membre = await requireMember((await getAssoActive())?.id);
  const historique = await historiqueDispo();
  let conversation: { id: string; echanges: EchangeSauve[] } | undefined;
  if (historique && conv && UUID.test(conv) && membre.assoId) {
    const { data } = await (await createClient())
      .from("assistant_conversations")
      .select("id, echanges")
      .eq("id", conv)
      .eq("asso_id", membre.assoId)
      .eq("user_id", membre.userId)
      .maybeSingle();
    if (data) conversation = { id: data.id, echanges: data.echanges as EchangeSauve[] };
  }
  const questions = suggestions(await chargerContexte(membre));
  // Cibles des # (événements à venir) et des @ (actions du rôle) dans la zone de question.
  const { data: prochains } = membre.assoId
    ? await (await createClient())
        .from("evenements")
        .select("id, titre, debut, lieu")
        .eq("asso_id", membre.assoId)
        .gte("debut", new Date().toISOString())
        .order("debut")
        .limit(8)
    : { data: [] };
  const dirige = membre.role === "bureau" || membre.role === "admin_espace";
  const actions = [
    { id: "tache", titre: "Créer une tâche", href: "/taches" },
    ...(dirige
      ? [
          { id: "evenement", titre: "Créer un événement", href: "/evenements/nouveau" },
          { id: "reunion", titre: "Préparer une réunion", href: "/reunions" },
          { id: "annonce", titre: "Publier une annonce", href: "/annonces" },
        ]
      : []),
  ];
  return (
    <>
      <Titre icone="message" sousTitre="Pose une question : la réponse cite les documents de l'asso.">
        Assistant
      </Titre>
      <Onglets onglets={ongletsAssistant(membre.role, historique)} actif="/assistant" label="Sections de l'assistant" />
      <Chat
        key={`${membre.assoId}/${conversation?.id ?? ""}`}
        questionInitiale={(q ?? "").slice(0, 300)}
        conversation={conversation}
        historique={historique}
        suggestions={questions}
        evenements={(prochains ?? []) as { id: string; titre: string; debut: string; lieu: string | null }[]}
        actions={actions}
      />
    </>
  );
}
