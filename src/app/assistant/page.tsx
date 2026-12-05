import { AppLayout } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { Chat } from "./Chat";
import { LIENS } from "../wiki/liens";

export default async function Assistant({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  await requireMember();
  return (
    <AppLayout liens={LIENS}>
      <h1 className="mb-2 text-4xl">Assistant</h1>
      <p className="mb-6 text-brun/80">Pose une question : la réponse cite les documents de l'asso.</p>
      <Chat questionInitiale={(q ?? "").slice(0, 300)} />
    </AppLayout>
  );
}
