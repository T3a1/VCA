import { createAdminClient } from "@/lib/supabase/admin";
import { askClaude } from "./claude";
import { searchChunks } from "./search";

export type WikiCategorie = "procedure" | "contact" | "partenaire" | "decision";

export type WikiFicheGeneree = {
  categorie: WikiCategorie;
  titre: string;
  contenu: string; // markdown
  sources: string[]; // documents.id
};

const CATEGORIES: Record<WikiCategorie, { requete: string; consigne: string }> = {
  procedure: {
    requete: "procédure étapes comment faire checklist organisation",
    consigne: "des procédures réutilisables (étapes numérotées, délais, responsables)",
  },
  contact: {
    requete: "contact responsable référent coordonnées interlocuteur",
    consigne: "des contacts utiles (qui, rôle, quand les solliciter, coordonnées si présentes)",
  },
  partenaire: {
    requete: "partenaire traiteur sponsor fournisseur devis contrat",
    consigne: "des partenaires et fournisseurs (historique, tarifs, conditions, contact)",
  },
  decision: {
    requete: "décision vote assemblée générale budget validé choix",
    consigne: "des décisions importantes (date, contexte, décision, conséquences)",
  },
};

const SYSTEM = `Tu rédiges le wiki d'une association étudiante à partir d'extraits de ses documents.
Règles : n'invente rien, utilise uniquement les extraits fournis ; écris en français, en markdown concis ;
ne recopie jamais de mot de passe, IBAN ou secret (les données masquées restent masquées).
Réponds UNIQUEMENT par un tableau JSON : [{"titre": string, "contenu": string, "sources": number[]}]
où "sources" liste les numéros [n] des extraits utilisés. Tableau vide si les extraits ne suffisent pas.`;

function extraireJson(texte: string): unknown {
  const debut = texte.indexOf("[");
  const fin = texte.lastIndexOf("]");
  if (debut === -1 || fin <= debut) return [];
  try {
    return JSON.parse(texte.slice(debut, fin + 1));
  } catch {
    return [];
  }
}

/** Génère les fiches d'une catégorie depuis les chunks de l'asso (sans écrire en base). */
export async function genererFiches(assoId: string, categorie: WikiCategorie): Promise<WikiFicheGeneree[]> {
  const { requete, consigne } = CATEGORIES[categorie];
  const chunks = await searchChunks(assoId, requete, "membre", 14) // wiki lisible par tous les membres;
  if (chunks.length === 0) return [];

  const extraits = chunks.map((c, i) => `[${i + 1}] (${c.titre})\n${c.contenu}`).join("\n\n");
  const reponse = await askClaude({
    system: SYSTEM,
    maxTokens: 3000,
    messages: [{ role: "user", content: `Extrait ${consigne}.\n\nExtraits :\n\n${extraits}` }],
  });

  const brut = extraireJson(reponse);
  if (!Array.isArray(brut)) return [];

  return brut.flatMap((f): WikiFicheGeneree[] => {
    if (!f || typeof f.titre !== "string" || typeof f.contenu !== "string") return [];
    const numeros: number[] = Array.isArray(f.sources) ? f.sources : [];
    const sources = [
      ...new Set(numeros.map((n) => chunks[n - 1]?.document_id).filter((id): id is string => !!id)),
    ];
    return [{ categorie, titre: f.titre.trim(), contenu: f.contenu.trim(), sources }];
  });
}

/**
 * Régénère les fiches IA du wiki d'une asso (les fiches éditées à la main sont conservées).
 * Serveur uniquement : vérifier les droits (bureau/ancien) avant l'appel.
 */
export async function genererWiki(assoId: string, userId?: string): Promise<{ crees: number }> {
  const supabase = createAdminClient();
  let crees = 0;

  for (const categorie of Object.keys(CATEGORIES) as WikiCategorie[]) {
    const fiches = await genererFiches(assoId, categorie);
    if (fiches.length === 0) continue;

    const { error: errDel } = await supabase
      .from("wiki_fiches")
      .delete()
      .eq("asso_id", assoId)
      .eq("categorie", categorie)
      .eq("genere_par_ia", true);
    if (errDel) throw new Error(`wiki_fiches delete: ${errDel.message}`);

    const { error } = await supabase.from("wiki_fiches").insert(
      fiches.map((f) => ({
        asso_id: assoId,
        categorie: f.categorie,
        titre: f.titre,
        contenu: f.contenu,
        sources: f.sources,
        genere_par_ia: true,
        updated_by: userId ?? null,
      })),
    );
    if (error) throw new Error(`wiki_fiches insert: ${error.message}`);
    crees += fiches.length;
  }
  return { crees };
}
