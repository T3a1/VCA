import { requireMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { extensionParId, lireValeurs } from "./index";

export type ExtensionAsso = {
  id: string;
  actif: boolean;
  /** Réglages non confidentiels. */
  config: Record<string, string>;
  /** Secrets déjà enregistrés (noms seulement). */
  secretsDefinis: string[];
};

const absente = (code?: string) => code === "PGRST205" || code === "42P01";

/** Extensions branchées par l'asso ; liste vide tant que la migration n'est pas appliquée. Serveur uniquement. */
export async function extensionsDeLAsso(assoId: string): Promise<ExtensionAsso[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("asso_extensions")
    .select("extension_id, actif, config, secrets_definis")
    .eq("asso_id", assoId);
  if (absente(error?.code)) return [];
  if (error) throw new Error(`extensions: ${error.message}`);
  return data.map((e) => ({
    id: e.extension_id as string,
    actif: e.actif as boolean,
    config: e.config as Record<string, string>,
    secretsDefinis: e.secrets_definis as string[],
  }));
}

export type Resultat = { ok: true } | { ok: false; erreur: string };

async function bureau(assoId: string) {
  const { role } = await requireMember(assoId);
  return role === "bureau" || role === "admin_espace";
}

/**
 * Branche ou met à jour une extension. Droits vérifiés ici (bureau ou admin d'espace), puis la RLS les revérifie.
 * Les secrets vont dans une table inaccessible aux comptes ; un secret laissé vide garde sa valeur.
 */
export async function enregistrerExtension(
  assoId: string,
  id: string,
  donnees: (nom: string) => string,
  actif = true,
): Promise<Resultat> {
  const ext = extensionParId(id);
  if (!ext) return { ok: false, erreur: "Extension inconnue." };
  if (!(await bureau(assoId))) return { ok: false, erreur: "Seul le bureau peut brancher une extension." };

  const actuelle = (await extensionsDeLAsso(assoId)).find((e) => e.id === id);
  const lu = lireValeurs(ext, donnees, actuelle?.secretsDefinis);
  if (lu.erreur) return { ok: false, erreur: lu.erreur };

  const secrets = ext.champs.filter((c) => c.secret);
  const config = Object.fromEntries(ext.champs.filter((c) => !c.secret && lu.valeurs![c.nom]).map((c) => [c.nom, lu.valeurs![c.nom]]));
  const definis = [...new Set([...(actuelle?.secretsDefinis ?? []), ...secrets.filter((c) => lu.valeurs![c.nom]).map((c) => c.nom)])];

  const supabase = await createClient();
  const { error } = await supabase
    .from("asso_extensions")
    .upsert(
      { asso_id: assoId, extension_id: id, actif, config, secrets_definis: definis, maj_le: new Date().toISOString() },
      { onConflict: "asso_id,extension_id" },
    );
  if (error) {
    console.error(error.message);
    return { ok: false, erreur: "L’enregistrement a échoué." };
  }

  const nouveaux = Object.fromEntries(secrets.filter((c) => lu.valeurs![c.nom]).map((c) => [c.nom, lu.valeurs![c.nom]]));
  if (Object.keys(nouveaux).length > 0) {
    const admin = createAdminClient();
    const { data: ancien } = await admin
      .from("asso_extension_secrets")
      .select("secrets")
      .eq("asso_id", assoId)
      .eq("extension_id", id)
      .maybeSingle();
    const { error: erreurSecret } = await admin
      .from("asso_extension_secrets")
      .upsert({ asso_id: assoId, extension_id: id, secrets: { ...(ancien?.secrets ?? {}), ...nouveaux } });
    if (erreurSecret) {
      console.error(erreurSecret.message);
      return { ok: false, erreur: "L’enregistrement a échoué." };
    }
  }
  return { ok: true };
}

/** Débranche une extension et efface ses secrets (cascade). */
export async function retirerExtension(assoId: string, id: string): Promise<Resultat> {
  if (!(await bureau(assoId))) return { ok: false, erreur: "Seul le bureau peut retirer une extension." };
  const supabase = await createClient();
  const { error } = await supabase.from("asso_extensions").delete().eq("asso_id", assoId).eq("extension_id", id);
  return error ? { ok: false, erreur: "Le retrait a échoué." } : { ok: true };
}

/**
 * Secret d'une extension active, pour un envoi côté serveur. L'appelant DOIT avoir vérifié les droits.
 * Ne jamais renvoyer cette valeur au navigateur.
 */
export async function lireSecret(assoId: string, id: string, nom: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data: ext } = await admin
    .from("asso_extensions")
    .select("actif")
    .eq("asso_id", assoId)
    .eq("extension_id", id)
    .maybeSingle();
  if (!ext?.actif) return null;
  const { data } = await admin
    .from("asso_extension_secrets")
    .select("secrets")
    .eq("asso_id", assoId)
    .eq("extension_id", id)
    .maybeSingle();
  const valeur = (data?.secrets as Record<string, string> | undefined)?.[nom];
  return valeur ?? null;
}

/** Met une extension en pause ou la réactive, sans toucher à ses réglages. */
export async function basculerExtension(assoId: string, id: string, actif: boolean): Promise<Resultat> {
  if (!(await bureau(assoId))) return { ok: false, erreur: "Seul le bureau peut modifier une extension." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("asso_extensions")
    .update({ actif, maj_le: new Date().toISOString() })
    .eq("asso_id", assoId)
    .eq("extension_id", id)
    .select("extension_id");
  return error || !data?.length ? { ok: false, erreur: "La modification a échoué." } : { ok: true };
}
