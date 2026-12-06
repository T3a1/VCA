import { Alerte, Badge, Card, Confirmer, EtatVide, Envoyer, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createAdminClient } from "@/lib/supabase/admin";
import { ongletsCloud } from "../onglets";
import { JOURS_CORBEILLE, purger } from "@/lib/cloud/corbeille";
import { restaurerDocument, supprimerDefinitivement } from "./actions";

const JOUR = 864e5;

export default async function Corbeille() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  if (!m.assoId || m.role !== "bureau") {
    return (
      <>
        <Titre icone="boite">Corbeille</Titre>
        <EtatVide>Réservé au bureau.</EtatVide>
      </>
    );
  }

  // Lecture par le serveur : la RLS masque la corbeille à tous. Rôle vérifié ci-dessus.
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("documents")
    .select("id, titre, supprime_le")
    .eq("asso_id", m.assoId)
    .not("supprime_le", "is", null)
    .order("supprime_le", { ascending: false });
  const echeance = Date.now() - JOURS_CORBEILLE * JOUR;
  const perimes = (data ?? []).filter((d) => Date.parse(d.supprime_le as string) < echeance);
  // Pas de tâche planifiée : les documents de plus de 30 jours sont purgés à l'ouverture de la corbeille.
  await purger(m.assoId, perimes.map((d) => d.id as string));
  const documents = (data ?? []).filter((d) => !perimes.includes(d));

  return (
    <>
      <Titre icone="boite" sousTitre={`Les documents supprimés restent ici ${JOURS_CORBEILLE} jours, puis disparaissent pour de bon.`}>
        Corbeille
      </Titre>
      <Onglets onglets={ongletsCloud(m.assoId, m.role)} actif="/cloud/corbeille" label="Cloud" />
      {error && <Alerte ton="info">La corbeille n&apos;est pas encore disponible : la mise à jour de la base reste à appliquer.</Alerte>}
      {!error && documents.length === 0 && <EtatVide>La corbeille est vide.</EtatVide>}
      <ul className="flex max-w-3xl flex-col gap-3">
        {documents.map((d) => {
          const reste = Math.max(0, Math.ceil((Date.parse(d.supprime_le as string) + JOURS_CORBEILLE * JOUR - Date.now()) / JOUR));
          return (
            <li key={d.id as string}>
              <Card className="flex flex-wrap items-center gap-3">
                <span className="min-w-0 flex-1 break-words font-semibold">{d.titre as string}</span>
                <Badge ton={reste <= 5 ? "terracotta" : "sable"}>{reste} j restants</Badge>
                <form action={restaurerDocument}>
                  <input type="hidden" name="asso" value={m.assoId!} />
                  <input type="hidden" name="document" value={d.id as string} />
                  <Envoyer enCours="Restauration…">Restaurer</Envoyer>
                </form>
                <form action={supprimerDefinitivement}>
                  <input type="hidden" name="asso" value={m.assoId!} />
                  <input type="hidden" name="document" value={d.id as string} />
                  <Confirmer
                    question="Supprimer définitivement ce document, ses extraits et ses versions ? C'est irréversible."
                    titre="Supprimer définitivement"
                    confirmation="Supprimer"
                  >
                    Supprimer définitivement
                  </Confirmer>
                </form>
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}
