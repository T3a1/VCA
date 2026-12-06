"use server";

import { requireMember } from "@/lib/auth";
import { creerJeton, estDuree, secretPartage, verifierJeton } from "@/lib/partage";
import { createClient } from "@/lib/supabase/server";

export type LienPartage = { chemin?: string; expire?: string; erreur?: string };

/** Lien de lecture temporaire d'un document (texte masqué), réservé au bureau de l'asso du document. */
export async function creerLienPartage(assoId: string, documentId: string, duree: string): Promise<LienPartage> {
  const membre = await requireMember(assoId);
  if (membre.role !== "bureau" || membre.assoId !== assoId) {
    return { erreur: "Seul le bureau peut partager un document." };
  }
  if (!estDuree(duree)) return { erreur: "Durée de partage inconnue : choisis 24 heures ou 7 jours." };

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("asso_id", assoId)
    .maybeSingle();
  if (!doc) return { erreur: "Document introuvable." };

  try {
    const secret = secretPartage();
    const jeton = creerJeton(doc.id, duree, secret);
    const exp = verifierJeton(jeton, secret)?.exp ?? 0;
    return { chemin: `/partage/${jeton}`, expire: new Date(exp * 1000).toISOString() };
  } catch (e) {
    console.error(e);
    return { erreur: "Partage indisponible : le secret de signature n'est pas configuré." };
  }
}
