import { embedDocuments, resumerDocument } from "@/lib/ai";
import { createAdminClient } from "@/lib/supabase/admin";
import { decouper } from "./chunks";
import { masquer } from "./masking";
import { parseDocument, type ParsedDocument } from "./parsers";

export type EtapeIngestion = "lecture" | "indexation" | "enregistrement";

export class ErreurIngestion extends Error {
  constructor(
    readonly etape: EtapeIngestion,
    cause: unknown,
  ) {
    super(`Ingestion (${etape}) : ${cause instanceof Error ? cause.message : JSON.stringify(cause)}`);
  }
}

/**
 * Ajoute un fichier à la mémoire d'une asso : lecture, masquage, découpage, embeddings, stockage.
 * Utilise la clé service role : l'appelant DOIT avoir vérifié les droits et que le dossier est à l'asso.
 */
export async function ingestFile(
  assoId: string,
  file: File,
  { dossierId = null, userId = null }: { dossierId?: string | null; userId?: string | null } = {},
): Promise<{ documentId: string; maskedCount: number }> {
  let parsed: ParsedDocument;
  try {
    parsed = await parseDocument(file.name, new Uint8Array(await file.arrayBuffer()));
  } catch (cause) {
    throw new ErreurIngestion("lecture", cause);
  }

  const { texte, maskedCount } = masquer(parsed.texte);
  const titre = masquer(file.name).texte;
  const morceaux = decouper(texte);

  // Tout ce qui peut échouer hors base passe avant la moindre écriture.
  let embeddings: number[][];
  try {
    embeddings = await embedDocuments(morceaux.map((morceau) => `${titre}\n\n${morceau}`));
  } catch (cause) {
    throw new ErreurIngestion("indexation", cause);
  }

  const supabase = createAdminClient();
  const storage = supabase.storage.from("docs");
  // Clé Storage sans accents ni caractères spéciaux.
  const nomSur = file.name.normalize("NFD").replace(/[^\w.-]+/g, "_");
  const chemin = `${assoId}/${crypto.randomUUID()}/${nomSur}`;
  const envoi = await storage.upload(chemin, file, { contentType: file.type || undefined });
  if (envoi.error) throw new ErreurIngestion("enregistrement", envoi.error);

  const { data: document, error } = await supabase
    .from("documents")
    .insert({
      asso_id: assoId,
      dossier_id: dossierId,
      titre,
      source: parsed.source,
      storage_path: chemin,
      contenu: texte,
      masked_count: maskedCount,
      date_doc: parsed.dateDoc || dateDuNom(file.name),
      uploaded_by: userId,
    })
    .select("id")
    .single();
  if (error) {
    await storage.remove([chemin]);
    throw new ErreurIngestion("enregistrement", error);
  }

  if (morceaux.length > 0) {
    const { error: erreurChunks } = await supabase.from("chunks").insert(
      morceaux.map((contenu, position) => ({
        document_id: document.id,
        asso_id: assoId,
        position,
        contenu,
        embedding: JSON.stringify(embeddings[position]), // format texte attendu par pgvector
      })),
    );
    if (erreurChunks) {
      await supabase.from("documents").delete().eq("id", document.id);
      await storage.remove([chemin]);
      throw new ErreurIngestion("enregistrement", erreurChunks);
    }
  }

  // Résumé IA : au mieux, un échec (quota, colonne absente) ne doit jamais faire échouer l'import.
  await resumerDocument(document.id).catch((e) => console.error("resume", e));

  return { documentId: document.id, maskedCount };
}

/** « 2024-09_CR_AG.md » -> 2024-09-01 */
function dateDuNom(nom: string): string | null {
  const [, annee, mois, jour = "01"] = /^(20\d{2})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?(?!\d)/.exec(nom) ?? [];
  return annee ? `${annee}-${mois}-${jour}` : null;
}
