import Link from "next/link";
import { Cadre } from "@/app/accueil/Cadre";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { Chat } from "./Chat";
import type { EchangeSauve } from "./historique";
import { createClient } from "@/lib/supabase/server";

export default async function Assistant({ searchParams }: { searchParams: Promise<{ q?: string; conv?: string }> }) {
  const { q, conv } = await searchParams;
  const membre = await requireMember((await getAssoActive())?.id);
  let conversation: { id: string; echanges: EchangeSauve[] } | undefined;
  if (conv && membre.assoId) {
    const { data } = await (await createClient())
      .from("assistant_conversations")
      .select("id, echanges")
      .eq("id", conv)
      .eq("asso_id", membre.assoId)
      .maybeSingle();
    if (data) conversation = { id: data.id, echanges: data.echanges as EchangeSauve[] };
  }
  return (
    <Cadre>
      <h1 className="mb-2 text-4xl">Assistant</h1>
      <p className="mb-6 text-brun/80">Pose une question : la réponse cite les documents de l'asso.</p>
      <p className="mb-4"><Link href="/assistant/historique" className="font-semibold underline">Mes conversations</Link></p>
      <Chat key={`${membre.assoId}/${conversation?.id ?? ""}`} conversation={conversation} questionInitiale={(q ?? "").slice(0, 300)} />
    </Cadre>
  );
}
