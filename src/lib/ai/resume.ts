import { createAdminClient } from "@/lib/supabase/admin";
import { askClaude } from "./claude";

const SYSTEM = `Tu résumes un document d'une association étudiante en 1 à 2 phrases en français (180 caractères environ).
Dis de quoi il parle et l'information clé (chiffre, date, décision). N'invente rien, ne recopie aucun mot de passe ni IBAN.
Réponds uniquement par le résumé.`;

/** Résume un document (texte déjà masqué) et l'enregistre dans documents.resume. Sans effet si la colonne n'existe pas encore. Serveur uniquement. */
export async function resumerDocument(documentId: string): Promise<string | null> {
  const supabase = createAdminClient();
  const { data: doc } = await supabase.from("documents").select("titre, contenu").eq("id", documentId).maybeSingle();
  if (!doc?.contenu?.trim()) return null;
  const resume = (
    await askClaude({
      system: SYSTEM,
      maxTokens: 150,
      messages: [{ role: "user", content: `Titre : ${doc.titre}\n\n${doc.contenu.slice(0, 6000)}` }],
    })
  )
    .trim()
    .slice(0, 400);
  const { error } = await supabase.from("documents").update({ resume }).eq("id", documentId);
  if (error) throw new Error(`documents.resume: ${error.message}`);
  return resume;
}

/** Résume les documents d'une asso qui n'ont pas encore de résumé (rattrapage des imports existants). */
export async function resumerDocumentsManquants(assoId: string, max = 10): Promise<number> {
  const { data } = await createAdminClient()
    .from("documents")
    .select("id")
    .eq("asso_id", assoId)
    .is("resume", null)
    .limit(max);
  let faits = 0;
  for (const d of data ?? []) {
    if (await resumerDocument(d.id)) faits++;
  }
  return faits;
}
