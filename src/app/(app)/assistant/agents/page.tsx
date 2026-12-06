import { Onglets, Titre, EtatVide } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { postesDeLAsso } from "./portees";
import { historiqueDispo } from "../dispo";
import { ongletsAssistant } from "../onglets";
import { agentsPourPostes, postesDe } from "@/lib/agents";
import Link from "next/link";
import { Agents, type LigneJournal } from "./Agents";

export default async function PageAgents({ searchParams }: { searchParams: Promise<{ tous?: string; evenement?: string }> }) {
  const { tous, evenement } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const permis = !!asso && (m.role === "bureau" || m.role === "admin_espace");
  const depuis = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { data } = permis
    ? await (await createClient()).from("evenements").select("id, titre, debut").eq("asso_id", asso.id).gte("debut", depuis).order("debut").limit(30)
    : { data: [] };
  // Agents du ou des postes occupés par le membre (mandats en cours à son nom) ; direction ou aucun mandat trouvé : tous.
  const supabase = await createClient();
  const [{ data: profil }, { data: mandats }] = permis
    ? await Promise.all([
        supabase.from("profiles").select("nom").eq("id", m.userId).maybeSingle(),
        supabase.from("mandats").select("poste, personne, debut, fin").eq("asso_id", asso.id),
      ])
    : [{ data: null }, { data: [] }];
  const lesPostes = permis ? await postesDeLAsso(supabase, asso.id) : [];
  const postesActuels = postesDe((mandats ?? []) as { poste: string; personne: string; debut: string; fin: string | null }[], profil?.nom ?? "", new Date().toISOString().slice(0, 10));
  const siens = agentsPourPostes(postesActuels);
  const visibles = tous === "1" || !siens ? null : siens;
  // Brouillons et historique du membre ; table absente (migration pas appliquée) : liste vide.
  const { data: lignes } = permis
    ? await (await createClient())
        .from("agent_brouillons")
        .select("id, evenement_id, source, action, statut, contenu, resultat, href, created_at")
        .eq("asso_id", asso.id)
        .neq("statut", "annule")
        .order("created_at", { ascending: false })
        .limit(40)
    : { data: [] };
  return (
    <>
      <Titre icone="message" sousTitre="Un agent par poste prépare le travail ; tu relis, puis tu confirmes.">
        Agents
      </Titre>
      <Onglets onglets={ongletsAssistant(m.role, await historiqueDispo())} actif="/assistant/agents" label="Sections de l'assistant" />
      {!permis ? (
        <EtatVide>Les agents sont réservés au bureau.</EtatVide>
      ) : (
        <>
          {siens && (
            <p className="text-sm">
              {visibles ? `Agents de ton poste (${postesActuels.join(", ")}). ` : "Tous les agents du bureau. "}
              <Link href={visibles ? "/assistant/agents?tous=1" : "/assistant/agents"} className="font-semibold underline">
                {visibles ? "Afficher tous les agents" : "Revenir à mon poste"}
              </Link>
            </p>
          )}
          <Agents visibles={visibles} postes={lesPostes} initial={evenement} evenements={(data ?? []).map((e) => ({ id: e.id, titre: e.titre, debut: e.debut }))} lignes={(lignes ?? []) as LigneJournal[]} />
        </>
      )}
    </>
  );
}
