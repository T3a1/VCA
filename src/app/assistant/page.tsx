import { AppLayout } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { Chat } from "./Chat";

const LIENS = [
  { href: "/espaces", label: "Espace" },
  { href: "/wiki", label: "Wiki" },
  { href: "/assistant", label: "Assistant" },
];

export default async function Assistant() {
  await requireMember();
  return (
    <AppLayout liens={LIENS}>
      <h1 className="mb-2 text-4xl">Assistant</h1>
      <p className="mb-6 text-brun/80">Pose une question : la réponse cite les documents de l'asso.</p>
      <Chat />
    </AppLayout>
  );
}
