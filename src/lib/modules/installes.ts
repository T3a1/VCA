import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * Modules installés par une asso ([] = base vide). null tant que la migration n'est pas appliquée :
 * à passer tel quel à `modulesVisibles`, qui affiche alors tout. Serveur uniquement.
 */
export const modulesInstalles = cache(async (assoId: string): Promise<string[] | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("asso_modules").select("module_id").eq("asso_id", assoId);
  if (error?.code === "PGRST205" || error?.code === "42P01") return null;
  if (error) throw new Error(`modules: ${error.message}`);
  return data.map((m) => m.module_id as string);
});
