import Link from "next/link";
import { Alerte, Button, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { supprimerConversation } from "../historique";
import { ongletsAssistant } from "../onglets";

export default async function Historique() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const { data, error } = m.assoId
    ? await (await createClient())
        .from("assistant_conversations")
        .select("id, titre, updated_at")
        .eq("asso_id", m.assoId)
        .eq("user_id", m.userId)
        .order("updated_at", { ascending: false })
        .limit(30)
    : { data: [], error: null };
  const absent = schemaAbsent(error);
  const erreur = !!error && !absent;

  return (
    <>
      <Titre icone="message" sousTitre="Reprends une conversation ou supprime-la. Elles ne sont visibles que par toi.">
        Mes conversations
      </Titre>
      <Onglets onglets={ongletsAssistant(m.role, !absent)} actif="/assistant/historique" label="Sections de l'assistant" />
      {absent && <EtatVide>L'historique des conversations n'est pas encore disponible.</EtatVide>}
      {erreur && <Alerte ton="erreur">Impossible de charger tes conversations, réessaie dans un instant.</Alerte>}
      {!error && data?.length === 0 && <EtatVide>Aucune conversation enregistrée : pose une question à l'assistant.</EtatVide>}
      <ul className="flex max-w-3xl flex-col gap-3">
        {data?.map((c) => (
          <li key={c.id}>
            <Card className="flex items-center justify-between gap-4">
              <div>
                <Link href={`/assistant?conv=${c.id}`} className="font-semibold underline decoration-moutarde decoration-2">
                  {c.titre}
                </Link>
                <p className="text-sm text-brun/70">
                  {new Date(c.updated_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </div>
              <form action={supprimerConversation.bind(null, c.id)}>
                <Button variant="secondaire" className="px-3 py-1">Supprimer</Button>
              </form>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
