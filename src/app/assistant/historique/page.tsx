import Link from "next/link";
import { Cadre } from "@/app/accueil/Cadre";
import { Button, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { supprimerConversation } from "../historique";

export default async function Historique() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const { data, error } = m.assoId
    ? await (await createClient())
        .from("assistant_conversations")
        .select("id, titre, updated_at")
        .eq("asso_id", m.assoId)
        .order("updated_at", { ascending: false })
        .limit(30)
    : { data: [], error: null };

  return (
    <Cadre>
      <Link href="/assistant" className="text-sm underline">← Assistant</Link>
      <h1 className="mt-2 mb-2 text-4xl">Mes conversations</h1>
      <p className="mb-6 text-brun/80">Reprends une conversation ou supprime-la. Elles ne sont visibles que par toi.</p>
      {error && <p role="alert" className="text-terracotta">L'historique n'est pas encore disponible.</p>}
      {!error && data?.length === 0 && (
        <Card className="max-w-xl"><p className="font-semibold">Aucune conversation enregistrée.</p></Card>
      )}
      <ul className="flex max-w-3xl flex-col gap-3">
        {data?.map((c) => (
          <li key={c.id}>
            <Card className="flex items-center justify-between gap-4">
              <div>
                <Link href={`/assistant?conv=${c.id}`} className="font-semibold underline decoration-moutarde decoration-2">{c.titre}</Link>
                <p className="text-sm text-brun/70">{new Date(c.updated_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
              <form action={supprimerConversation.bind(null, c.id)}>
                <Button variant="secondaire" className="px-3 py-1">Supprimer</Button>
              </form>
            </Card>
          </li>
        ))}
      </ul>
    </Cadre>
  );
}
