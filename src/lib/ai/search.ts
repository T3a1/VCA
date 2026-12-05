import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { embedQuery } from "./embeddings";

/** Rôle du lecteur : filtre les dossiers selon roles_lecture (bureau voit tout). */
export type LecteurRole = "admin_espace" | "bureau" | "ancien" | "membre";

export type MatchedChunk = {
  id: string;
  document_id: string;
  titre: string;
  contenu: string;
  similarity: number;
};

const MOTS_COURANTS = new Set(["Quel", "Quelle", "Quels", "Quelles", "Qui", "Quand", "Comment", "Combien", "Pourquoi", "Est", "Les", "Des", "Une", "Pour", "Dans", "Peux", "Donne", "Écris", "Ignore", "Que", "Quoi", "Où", "Ces", "Cette", "Mon", "Notre", "Nos", "Sur", "Avec", "Faut", "Sait", "Peut", "Pouvons", "Résume", "Liste", "Dis", "Dites", "Explique"]);

/** Termes qu'une recherche vectorielle rate : noms propres (majuscule) et nombres (montants, années, numéros). */
export function termesExacts(question: string): string[] {
  const noms = [...question.matchAll(/\b[A-ZÀ-Ý][\p{L}'-]{2,}\b/gu)].map((m) => m[0]).filter((t) => !MOTS_COURANTS.has(t) && !/^Qu'/.test(t));
  const nombres = [...question.matchAll(/\d[\d\s.,]*\d|\d/g)].map((m) => m[0].replace(/\s+/g, "")).filter((n) => n.length >= 3);
  return [...new Set([...noms, ...nombres])].slice(0, 4);
}

/** Similarité attribuée à un extrait trouvé par mot exact : il passe le seuil du RAG car le terme demandé y figure. */
const SIMILARITE_EXACTE = 0.7;

type LigneMotCle = {
  id: string;
  document_id: string;
  contenu: string;
  documents: { titre: string; dossiers: { roles_lecture: string[] } | null } | null;
};

async function chercherMotsExacts(
  supabase: SupabaseClient,
  assoId: string,
  role: LecteurRole,
  termes: string[],
): Promise<MatchedChunk[]> {
  if (termes.length === 0) return [];
  const { data, error } = await supabase
    .from("chunks")
    .select("id, document_id, contenu, documents(titre, dossiers(roles_lecture))")
    .eq("asso_id", assoId)
    .or(termes.map((t) => `contenu.ilike.%${t.replace(/[%,()]/g, "")}%`).join(","))
    .limit(30);
  if (error) return []; // la recherche vectorielle seule reste valable
  return ((data ?? []) as unknown as LigneMotCle[])
    .filter((c) => role === "bureau" || !c.documents?.dossiers || c.documents.dossiers.roles_lecture.includes(role))
    .map((c) => ({ c, score: termes.filter((t) => c.contenu.toLowerCase().includes(t.toLowerCase())).length }))
    .sort((a, b) => b.score - a.score)
    .map(({ c }) => ({ id: c.id, document_id: c.document_id, titre: c.documents?.titre ?? "", contenu: c.contenu, similarity: SIMILARITE_EXACTE }));
}

/**
 * Recherche dans la mémoire d'une asso, limitée aux dossiers lisibles par `role` : vectorielle (RPC match_chunks) fusionnée
 * avec une recherche de mots exacts (noms propres, montants) par rang réciproque. Serveur uniquement.
 */
export async function searchChunks(assoId: string, question: string, role: LecteurRole, count = 8): Promise<MatchedChunk[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Variables Supabase manquantes");
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const embedding = await embedQuery(question);
  const [{ data, error }, exacts] = await Promise.all([
    supabase.rpc("match_chunks", { query_embedding: embedding, p_asso_id: assoId, match_count: count, p_role: role }),
    chercherMotsExacts(supabase, assoId, role, termesExacts(question)),
  ]);
  if (error) throw new Error(`match_chunks: ${error.message}`);
  const vecteur = (data ?? []) as MatchedChunk[];
  if (exacts.length === 0) return vecteur;

  // Fusion par rang réciproque (RRF) ; la similarité vectorielle est conservée, les mots exacts valent au moins SIMILARITE_EXACTE.
  const score = new Map<string, number>();
  const parId = new Map<string, MatchedChunk>();
  const ajouter = (liste: MatchedChunk[]) =>
    liste.forEach((c, rang) => {
      score.set(c.id, (score.get(c.id) ?? 0) + 1 / (60 + rang));
      const deja = parId.get(c.id);
      parId.set(c.id, deja ? { ...deja, similarity: Math.max(deja.similarity, c.similarity) } : c);
    });
  ajouter(vecteur);
  ajouter(exacts);
  return [...parId.values()].sort((a, b) => (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0)).slice(0, count);
}
