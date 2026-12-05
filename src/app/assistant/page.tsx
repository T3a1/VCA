import { Cadre } from "@/app/accueil/Cadre";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { Chat } from "./Chat";

export default async function Assistant({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const membre = await requireMember((await getAssoActive())?.id);
  return (
    <Cadre>
      <h1 className="mb-2 text-4xl">Assistant</h1>
      <p className="mb-6 text-brun/80">Pose une question : la réponse cite les documents de l'asso.</p>
      <Chat key={membre.assoId} questionInitiale={(q ?? "").slice(0, 300)} />
    </Cadre>
  );
}
