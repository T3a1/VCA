import { embedDocuments } from "@/lib/ai";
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
    super(`Ingestion (${etape}) : ${cause instanceof Error ? cause.message : JSON.stringify(cause)}`, { cause });
  }
}

/** Lecture et masquage sans rien écrire : sert à la relecture avant enregistrement. */
export async function analyserFichier(file: File, termes: string[] = []) {
  let parsed: ParsedDocument;
  try {
    parsed = await parseDocument(file.name, new Uint8Array(await file.arrayBuffer()));
  } catch (cause) {
    throw new ErreurIngestion("lecture", cause);
  }
  return { ...masquer(parsed.texte, termes), source: parsed.source, dateDoc: parsed.dateDoc };
}

/** Lecture, masquage, découpage et embeddings, puis envoi de l'original. N'écrit rien en base. */
async function preparer(assoId: string, file: File, termes: string[]) {
  const parsed = await analyserFichier(file, termes);
  const titre = masquer(file.name, termes).texte;
  const morceaux = decouper(parsed.texte);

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

  return {
    supabase,
    storage,
    chemin,
    titre,
    texte: parsed.texte,
    maskedCount: parsed.maskedCount,
    source: parsed.source,
    dateDoc: parsed.dateDoc || dateDuNom(file.name),
    chunks: morceaux.map((contenu, position) => ({
      position,
      contenu,
      embedding: JSON.stringify(embeddings[position]), // format texte attendu par pgvector
    })),
  };
}

/**
 * Ajoute un fichier à la mémoire d'une asso : lecture, masquage, découpage, embeddings, stockage.
 * Utilise la clé service role : l'appelant DOIT avoir vérifié les droits et que le dossier est à l'asso.
 */
export async function ingestFile(
  assoId: string,
  file: File,
  {
    dossierId = null,
    userId = null,
    termes = [],
  }: { dossierId?: string | null; userId?: string | null; termes?: string[] } = {},
): Promise<{ documentId: string; maskedCount: number }> {
  const { supabase, storage, chemin, titre, texte, maskedCount, source, dateDoc, chunks } = await preparer(
    assoId,
    file,
    termes,
  );

  const { data: document, error } = await supabase
    .from("documents")
    .insert({
      asso_id: assoId,
      dossier_id: dossierId,
      titre,
      source,
      storage_path: chemin,
      contenu: texte,
      masked_count: maskedCount,
      date_doc: dateDoc,
      uploaded_by: userId,
    })
    .select("id")
    .single();
  if (error) {
    await storage.remove([chemin]);
    throw new ErreurIngestion("enregistrement", error);
  }

  if (chunks.length > 0) {
    const { error: erreurChunks } = await supabase
      .from("chunks")
      .insert(chunks.map((chunk) => ({ ...chunk, document_id: document.id, asso_id: assoId })));
    if (erreurChunks) {
      await supabase.from("documents").delete().eq("id", document.id);
      await storage.remove([chemin]);
      throw new ErreurIngestion("enregistrement", erreurChunks);
    }
  }

  return { documentId: document.id, maskedCount };
}

/**
 * Remplace le fichier d'un document en archivant la version courante.
 * Mêmes précautions que ingestFile : l'appelant DOIT avoir vérifié les droits.
 */
export async function remplacerFichier(assoId: string, documentId: string, file: File, userId: string) {
  const { supabase, storage, chemin, titre, texte, maskedCount, source, dateDoc, chunks } = await preparer(
    assoId,
    file,
    [],
  );
  const { error } = await supabase.rpc("remplacer_document", {
    p_document: documentId,
    p_asso: assoId,
    p_auteur: userId,
    p_titre: titre,
    p_source: source,
    p_chemin: chemin,
    p_contenu: texte,
    p_masques: maskedCount,
    p_date: dateDoc,
    p_chunks: chunks,
  });
  if (error) {
    await storage.remove([chemin]);
    throw new ErreurIngestion("enregistrement", error);
  }
}

/** « 2024-09_CR_AG.md » -> 2024-09-01 */
function dateDuNom(nom: string): string | null {
  const [, annee, mois, jour = "01"] = /^(20\d{2})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?(?!\d)/.exec(nom) ?? [];
  return annee ? `${annee}-${mois}-${jour}` : null;
}
