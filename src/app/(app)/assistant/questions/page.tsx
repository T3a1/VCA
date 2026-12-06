import Link from "next/link";
import { Alerte, Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { historiqueDispo } from "../dispo";
import { ongletsAssistant } from "../onglets";

export default async function Questions() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const autorise = !!m.assoId && (m.role === "bureau" || m.role === "ancien");
  const { data, error } = autorise
    ? await (await createClient())
        .from("assistant_retours")
        .select("id, question, trouve, utile, created_at")
        .eq("asso_id", m.assoId!)
        .or("trouve.eq.false,utile.eq.false")
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [], error: null };

  return (
    <>
      <Titre icone="message" sousTitre="Ce que les membres ont demandé sans trouver de réponse utile : autant de documents à ajouter.">
        Questions sans réponse
      </Titre>
      <Onglets onglets={ongletsAssistant(m.role, await historiqueDispo())} actif="/assistant/questions" label="Sections de l'assistant" />
      {!autorise && <EtatVide>Cette liste est réservée au bureau et aux anciens.</EtatVide>}
      {autorise && error && <Alerte ton="erreur">La liste n'est pas encore disponible.</Alerte>}
      {autorise && !error && data?.length === 0 && <EtatVide>Aucune question sans réponse pour l'instant.</EtatVide>}
      <ul className="flex max-w-3xl flex-col gap-3">
        {data?.map((q) => (
          <li key={q.id}>
            <Card>
              <p className="font-semibold">{q.question}</p>
              <p className="mt-1 flex items-center gap-2 text-sm text-brun/70">
                {!q.trouve && <Badge ton="sable">Aucun document trouvé</Badge>}
                {q.utile === false && <Badge ton="sable">Jugée inutile</Badge>}
                {new Date(q.created_at).toLocaleDateString("fr-FR")}
              </p>
            </Card>
          </li>
        ))}
      </ul>
      {autorise && (
        <p className="mt-6"><Link href="/cloud" className="font-semibold text-terracotta underline">Ajouter des documents dans le cloud</Link></p>
      )}
    </>
  );
}
