import { Alerte, Card, EtatVide, Titre } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { schemaAbsent } from "@/lib/supabase/absent";
import { construireImpact, debutPeriode, moisGlissants, resumeSubvention, type Creneau } from "@/lib/impact";
import { contexte } from "../materiel/commun";
import { Copier } from "./Copier";
import { Graphique } from "./Graphique";

type Rangee = Record<string, unknown>;

export default async function PageImpact() {
  const { asso, role } = await contexte();
  if (role !== "bureau" && role !== "admin_espace")
    return (
      <>
        <Titre icone="coeur">Impact de l’asso</Titre>
        <Alerte>Les chiffres d’impact sont réservés au bureau et aux administrateurs de l’espace.</Alerte>
      </>
    );

  const mois = moisGlissants(new Date());
  const debut = debutPeriode(mois);
  const supabase = await createClient();

  /** Lecture tolérante : `null` si la table n'existe pas encore, erreur sinon. */
  const lire = async (nom: string, requete: PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>) => {
    const { data, error } = await requete;
    if (schemaAbsent(error)) return null;
    if (error) throw new Error(`impact ${nom}: ${error.message}`);
    return (data ?? []) as Rangee[];
  };

  const [creneaux, evenements, entraides, prets, documents, adherents] = await Promise.all([
    lire("benevoles", supabase.from("benevole_creneaux").select("debut, fin, evenements!inner(asso_id), benevoles(user_id)").eq("evenements.asso_id", asso.id).gte("debut", debut)),
    lire("evenements", supabase.from("evenements").select("id, debut").eq("asso_id", asso.id).gte("debut", debut).lte("debut", new Date().toISOString())),
    lire("entraide", supabase.from("entraides").select("created_at").eq("asso_id", asso.id).eq("type", "demande").gte("created_at", debut)),
    lire("prets", supabase.from("prets").select("retour_prevu").eq("asso_id", asso.id).gte("retour_prevu", debut)),
    lire("documents", supabase.from("documents").select("created_at").eq("asso_id", asso.id).gte("created_at", debut)),
    lire("adherents", supabase.from("adherents").select("id").eq("asso_id", asso.id).eq("payee", true)),
  ]);

  const ids = (evenements ?? []).map((e) => String(e.id));
  const inscriptions =
    evenements && ids.length > 0
      ? await lire("inscriptions", supabase.from("inscriptions").select("evenement_id").in("evenement_id", ids))
      : evenements
        ? []
        : null;
  const debutEvt = new Map((evenements ?? []).map((e) => [String(e.id), String(e.debut)]));

  const indicateurs = construireImpact(
    {
      creneaux: creneaux && creneaux.map((c): Creneau => ({
        debut: String(c.debut),
        fin: String(c.fin),
        benevoles: ((c.benevoles ?? []) as { user_id: string }[]).map((b) => b.user_id),
      })),
      evenements: evenements && evenements.map((e) => String(e.debut)),
      inscriptions: inscriptions && inscriptions.map((i) => debutEvt.get(String(i.evenement_id)) ?? "").filter(Boolean),
      entraides: entraides && entraides.map((e) => String(e.created_at)),
      prets: prets && prets.map((p) => String(p.retour_prevu)),
      documents: documents && documents.map((d) => String(d.created_at)),
      adherents: adherents && adherents.length,
    },
    mois,
  );

  return (
    <div className="flex flex-col gap-4">
      <Titre icone="coeur" sousTitre={`${asso.nom} : les 12 derniers mois, d’après ce qui est enregistré dans AssoHUB.`}>
        Impact de l’asso
      </Titre>
      {indicateurs.length === 0 && <EtatVide>Aucun module actif ne permet encore de chiffrer l’impact.</EtatVide>}
      <div className="grid gap-4 md:grid-cols-2">
        {indicateurs.map((i) => (
          <Card key={i.id} className="flex flex-col gap-2">
            <h2 className="text-lg">{i.titre}</h2>
            <p className="text-4xl font-semibold text-terracotta">{i.total.toLocaleString("fr-FR")}</p>
            {i.serie ? <Graphique indicateur={i} mois={mois} /> : <p className="text-sm">Total à jour, sans évolution mensuelle.</p>}
          </Card>
        ))}
      </div>
      {indicateurs.length > 0 && (
        <Card>
          <Copier texte={resumeSubvention(asso.nom, mois, indicateurs)} />
        </Card>
      )}
    </div>
  );
}
