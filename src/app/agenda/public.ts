import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type FichePublique = {
  titre: string;
  description: string | null;
  lieu: string | null;
  debut: string;
  fin: string;
  asso: string | null;
  inscriptions: boolean;
};

/** Ce qu'un visiteur anonyme peut voir : seulement un événement publié par le bureau. Service role. */
export const lireEvenementPublic = cache(async (id: string): Promise<FichePublique | null> => {
  if (!UUID.test(id)) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("evenement_publics")
    .select("evenements(titre, description, lieu, debut, fin, assos!evenements_asso_id_fkey(nom))")
    .eq("evenement_id", id)
    .maybeSingle();
  if (error) console.error(`agenda: ${error.message}`);
  if (!data) return null;
  const e = [data.evenements].flat()[0] as unknown as Omit<FichePublique, "asso" | "inscriptions"> & { assos: { nom: string } | null };
  const { data: reglage } = await admin.from("inscription_reglages").select("ouvertes").eq("evenement_id", id).maybeSingle();
  return {
    titre: e.titre,
    description: e.description,
    lieu: e.lieu,
    debut: e.debut,
    fin: e.fin,
    asso: e.assos?.nom ?? null,
    inscriptions: !!reglage?.ouvertes && Date.parse(e.fin) > Date.now(),
  };
});
