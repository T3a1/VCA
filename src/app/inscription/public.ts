import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ce qu'un visiteur anonyme peut voir : seulement un événement aux inscriptions ouvertes.
 * Service role : aucune donnée sur les inscrits ne sort d'ici, uniquement leur nombre.
 */
export async function lireInscriptionPublique(id: string) {
  if (!UUID.test(id)) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("inscription_reglages")
    .select("ouvertes, capacite, evenements(titre, description, lieu, debut, fin, assos!evenements_asso_id_fkey(nom))")
    .eq("evenement_id", id)
    .maybeSingle();
  if (error) console.error(`inscriptions: ${error.message}`);
  if (!data?.ouvertes) return null;
  const evenement = [data.evenements].flat()[0] as unknown as {
    titre: string;
    description: string | null;
    lieu: string | null;
    debut: string;
    fin: string;
    assos: { nom: string } | null;
  };
  if (Date.parse(evenement.fin) <= Date.now()) return null;
  const { count } = await admin.from("inscriptions").select("id", { count: "exact", head: true }).eq("evenement_id", id);
  // Tarifs : table absente (migration pas appliquée) = pas de tarifs, inscription comme avant.
  const { data: t, error: errT } = await admin.from("billet_tarifs").select("id, nom, prix, places").eq("evenement_id", id).order("created_at");
  const { data: pris } = t?.length ? await admin.from("inscriptions").select("tarif_id").eq("evenement_id", id) : { data: [] };
  const tarifs = (errT ? [] : t ?? []).map((x) => {
    const n = (pris ?? []).filter((i) => i.tarif_id === x.id).length;
    return { id: x.id as string, nom: x.nom as string, prix: Number(x.prix), restantes: x.places === null ? null : Math.max(0, (x.places as number) - n) };
  });
  const restantes = data.capacite === null ? null : Math.max(0, data.capacite - (count ?? 0));
  return { evenement, restantes, tarifs };
}
