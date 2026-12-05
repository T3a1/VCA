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

const normaliser = (t: string) =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Régénère le wiki d'une asso, sans doublon : une fiche déjà présente (même catégorie et même titre) est mise à jour
 * en gardant son id, les nouvelles sont créées, les fiches IA qui ne ressortent plus sont retirées, et les fiches
 * éditées à la main sont toujours conservées. Une catégorie en échec ne casse pas les autres.
 * Serveur uniquement : vérifier les droits (bureau/ancien) avant l'appel.
 */
export async function genererWiki(
  assoId: string,
  userId?: string,
): Promise<{ crees: number; misAJour: number; retirees: number }> {
  const supabase = createAdminClient();
  const categories = Object.keys(CATEGORIES) as WikiCategorie[];
  const resultats = await Promise.allSettled(categories.map((c) => genererFiches(assoId, c)));
  const echec = resultats.find((r) => r.status === "rejected");
  if (echec && resultats.every((r) => r.status === "rejected")) throw (echec as PromiseRejectedResult).reason;

  const { data: existantes, error: errLecture } = await supabase
    .from("wiki_fiches")
    .select("id, categorie, titre, genere_par_ia")
    .eq("asso_id", assoId);
  if (errLecture) throw new Error(`wiki_fiches select: ${errLecture.message}`);

  const cle = (categorie: string, titre: string) => `${categorie}/${normaliser(titre)}`;
  const parCle = new Map((existantes ?? []).map((f) => [cle(f.categorie, f.titre), f]));
  const vues = new Set<string>();
  let crees = 0;
  let misAJour = 0;
  let retirees = 0;

  for (const [idx, resultat] of resultats.entries()) {
    if (resultat.status !== "fulfilled" || resultat.value.length === 0) continue;
    const categorie = categories[idx];
    for (const f of resultat.value) {
      const k = cle(categorie, f.titre);
      if (vues.has(k)) continue; // doublon dans la génération
      vues.add(k);
      const ancienne = parCle.get(k);
      const champs = { titre: f.titre, contenu: f.contenu, sources: f.sources, updated_by: userId ?? null, updated_at: new Date().toISOString() };
      if (!ancienne) {
        const { error } = await supabase.from("wiki_fiches").insert({ asso_id: assoId, categorie, genere_par_ia: true, ...champs });
        if (error) throw new Error(`wiki_fiches insert: ${error.message}`);
        crees++;
      } else if (ancienne.genere_par_ia) {
        const { error } = await supabase.from("wiki_fiches").update(champs).eq("id", ancienne.id);
        if (error) throw new Error(`wiki_fiches update: ${error.message}`);
        misAJour++;
      } // fiche éditée à la main : conservée telle quelle
    }
    // Fiches IA de cette catégorie qui ne ressortent plus : retirées (la catégorie a bien été régénérée).
    const aRetirer = (existantes ?? []).filter(
      (f) => f.categorie === categorie && f.genere_par_ia && !vues.has(cle(f.categorie, f.titre)),
    );
    if (aRetirer.length) {
      const { error } = await supabase.from("wiki_fiches").delete().in("id", aRetirer.map((f) => f.id));
      if (error) throw new Error(`wiki_fiches delete: ${error.message}`);
      retirees += aRetirer.length;
    }
  }
  return { crees, misAJour, retirees };
}
