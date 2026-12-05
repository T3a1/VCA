import { createClient } from "@supabase/supabase-js";
import { embedQuery } from "./embeddings";

export type MatchedChunk = {
  id: string;
  document_id: string;
  titre: string;
  contenu: string;
  similarity: number;
};

/** Recherche vectorielle dans la mémoire d'une asso (RPC match_chunks). Serveur uniquement. */
export async function searchChunks(assoId: string, question: string, count = 8): Promise<MatchedChunk[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Variables Supabase manquantes");
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const embedding = await embedQuery(question);
  const { data, error } = await supabase.rpc("match_chunks", {
    query_embedding: embedding,
    p_asso_id: assoId,
    match_count: count,
  });
  if (error) throw new Error(`match_chunks: ${error.message}`);
  return (data ?? []) as MatchedChunk[];
}
