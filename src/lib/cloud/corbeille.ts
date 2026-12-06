import { createAdminClient } from "@/lib/supabase/admin";
import { cheminDeLAsso } from "./fichiers";

export const JOURS_CORBEILLE = 30;

/** Efface définitivement des documents de la corbeille : lignes (extraits et versions en cascade), puis fichiers. */
/** Serveur uniquement : l'appelant a vérifié que l'utilisateur est du bureau de `assoId`. */
export async function purger(assoId: string, ids: string[]) {
  if (ids.length === 0) return;
  const admin = createAdminClient();
  const { data: versions } = await admin
    .from("document_versions")
    .select("storage_path")
    .eq("asso_id", assoId)
    .in("document_id", ids);
  const { data } = await admin
    .from("documents")
    .delete()
    .eq("asso_id", assoId)
    .in("id", ids)
    .not("supprime_le", "is", null)
    .select("storage_path");
  const chemins = [...(data ?? []), ...(versions ?? [])]
    .map((l) => l.storage_path as string | null)
    .filter((c): c is string => !!c && cheminDeLAsso(c, assoId));
  if (chemins.length > 0) {
    const retrait = await admin.storage.from("docs").remove(chemins);
    if (retrait.error) console.error(retrait.error);
  }
}
