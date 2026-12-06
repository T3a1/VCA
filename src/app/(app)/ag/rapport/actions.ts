"use server";

import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { genererRapport, RapportVide, type DonneesRapport, type SourceRapport } from "@/lib/ai/rapport";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { nomDuBilan } from "../../evenements/[id]/bilan/document";
import { contexte } from "../commun";

export type EtatRapport = { texte?: string; sources?: SourceRapport[]; du?: string; au?: string; erreur?: string };

const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const somme = (valeurs: unknown[]) => valeurs.reduce<number>((t, v) => t + Number(v), 0);

/** Les tables non migrées sont ignorées (liste vide) ; toute autre erreur remonte. */
function lire<T>(r: { data: T[] | null; error: { code?: string; message: string } | null }, nom: string): T[] {
  if (r.error && !schemaAbsent(r.error)) throw new Error(`${nom}: ${r.error.message}`);
  return r.data ?? [];
}

/** Rapport moral à la demande : rien n'est stocké, le bureau relit et corrige le brouillon. */
export async function genererRapportMoral(_: EtatRapport, form: FormData): Promise<EtatRapport> {
  const { asso, role } = await contexte();
  if (role !== "bureau") return { erreur: "Seul le bureau peut générer le rapport moral." };

  const du = String(form.get("du") ?? "");
  const au = String(form.get("au") ?? "");
  if (!JOUR.test(du) || !JOUR.test(au) || Number.isNaN(Date.parse(du)) || Number.isNaN(Date.parse(au)))
    return { erreur: "Choisis une date de début et une date de fin valides." };
  if (du > au) return { erreur: "La date de début doit précéder la date de fin." };
  if (Date.parse(au) - Date.parse(du) > 800 * 86_400_000) return { erreur: "La période ne peut pas dépasser environ deux ans." };
  if (!process.env.GEMINI_API_KEY) return { erreur: "Génération indisponible : la clé GEMINI_API_KEY n'est pas configurée." };

  try {
    const supabase = await createClient();
    const fin = `${au}T23:59:59`;
    const [evts, deps, buds, fiches, taches, mandats, ags] = await Promise.all([
      supabase.from("evenements").select("id, titre, debut, lieu").eq("asso_id", asso.id).gte("debut", du).lte("debut", fin).order("debut").limit(40),
      supabase.from("depenses").select("budget_id, montant").eq("asso_id", asso.id).gte("date_depense", du).lte("date_depense", au),
      supabase.from("budgets").select("id, titre, montant_prevu").eq("asso_id", asso.id),
      supabase.from("wiki_fiches").select("id, titre, contenu").eq("asso_id", asso.id).eq("categorie", "decision").gte("updated_at", du).lte("updated_at", fin).limit(15),
      supabase.from("taches").select("statut").eq("asso_id", asso.id).gte("created_at", du).lte("created_at", fin),
      supabase.from("mandats").select("poste, personne, debut, fin").eq("asso_id", asso.id).lte("debut", au),
      supabase.from("assemblees").select("id, tenue_le, presents, inscrits, decisions").eq("asso_id", asso.id).gte("tenue_le", du).lte("tenue_le", au).order("tenue_le"),
    ]);

    const evenements = lire(evts, "evenements");
    // Les bilans sont des documents nommés d'après l'événement (voir nomDuBilan) : on retrouve ceux de la période.
    const noms = evenements.map((e) => nomDuBilan(e.titre, e.debut));
    const bilans = noms.length
      ? lire(await supabase.from("documents").select("titre, contenu").eq("asso_id", asso.id).in("titre", noms), "documents")
      : [];
    const bilanDe = new Map(bilans.map((b) => [b.titre, b.contenu as string | null]));

    const depenses = lire(deps, "depenses");
    const budgets = lire(buds, "budgets");
    const tresorerie = !deps.error && !buds.error;
    const listeTaches = lire(taches, "taches");

    const donnees: DonneesRapport = {
      asso: asso.nom,
      du,
      au,
      evenements: evenements.map((e) => ({ ...e, bilan: bilanDe.get(nomDuBilan(e.titre, e.debut)) ?? null })),
      finances: tresorerie
        ? {
            prevu: somme(budgets.map((b) => b.montant_prevu)),
            depense: somme(depenses.map((d) => d.montant)),
            parBudget: budgets
              .map((b) => ({ titre: b.titre as string, prevu: Number(b.montant_prevu), reel: somme(depenses.filter((d) => d.budget_id === b.id).map((d) => d.montant)) }))
              .filter((b) => b.reel > 0),
          }
        : null,
      decisions: lire(fiches, "wiki_fiches"),
      taches: taches.error ? null : { total: listeTaches.length, faites: listeTaches.filter((t) => t.statut === "fait").length },
      mandats: lire(mandats, "mandats").filter((m) => !m.fin || m.fin >= du),
      assemblees: lire(ags, "assemblees"),
    };

    const { texte, sources } = await genererRapport(donnees);
    return { texte, sources, du, au };
  } catch (erreur) {
    if (erreur instanceof QuotaError) return { erreur: MESSAGE_QUOTA };
    if (erreur instanceof RapportVide) return { erreur: "Aucune donnée sur cette période : élargis les dates ou saisis d'abord des événements, des dépenses ou des décisions." };
    console.error(erreur);
    return { erreur: "La génération a échoué, réessaie." };
  }
}
