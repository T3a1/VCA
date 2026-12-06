"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { schemaAbsent } from "@/lib/supabase/absent";
import {
  IMPORT_MAX_OCTETS,
  analyserAdhesions,
  analyserMateriel,
  type Adherent,
  type Analyse,
  type Materiel,
  type TypeImport,
} from "@/lib/csv-import";

/** Asso active et rôle du compte. La RLS reste la vraie barrière. */
export async function contexte() {
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const membre = await requireMember(asso.id);
  return { asso, ...membre, ecrit: membre.role === "bureau" };
}

export type Apercu = {
  lignes: { numero: number; cellules: string[]; erreur?: string }[];
  valides: number;
  erreur?: string;
};
export type Resultat = { ok: boolean; message: string };

async function lire(type: TypeImport, f: FormData): Promise<{ analyse?: Analyse<Adherent | Materiel>; erreur?: string }> {
  const { ecrit } = await contexte();
  if (!ecrit) return { erreur: "Import réservé au bureau." };
  const fichier = f.get("csv");
  if (!(fichier instanceof File) || !fichier.size) return { erreur: "Choisis un fichier CSV." };
  if (fichier.size > IMPORT_MAX_OCTETS) return { erreur: "Fichier trop gros (1 Mo maximum)." };
  const texte = await fichier.text();
  const analyse = type === "adhesions" ? analyserAdhesions(texte) : analyserMateriel(texte);
  return analyse.erreurGlobale ? { erreur: analyse.erreurGlobale } : { analyse };
}

export async function previsualiser(type: TypeImport, f: FormData): Promise<Apercu> {
  const { analyse, erreur } = await lire(type, f);
  if (!analyse) return { lignes: [], valides: 0, erreur };
  return {
    lignes: analyse.lignes.map((l) => ({ numero: l.numero, cellules: l.brute, erreur: l.erreur })),
    valides: analyse.lignes.filter((l) => l.valeur).length,
  };
}

/** Insère seulement les lignes valides, avec le client de l'utilisateur (RLS) comme le formulaire manuel. */
export async function confirmer(type: TypeImport, f: FormData): Promise<Resultat> {
  const { analyse, erreur } = await lire(type, f);
  if (!analyse) return { ok: false, message: erreur ?? "Import impossible." };
  const { asso } = await contexte();
  const valeurs = analyse.lignes.flatMap((l) => (l.valeur ? [l.valeur] : []));
  if (!valeurs.length) return { ok: false, message: "Aucune ligne valide à importer." };
  const supabase = await createClient();
  const { error } =
    type === "adhesions"
      ? await supabase
          .from("adherents")
          .upsert((valeurs as Adherent[]).map((v) => ({ ...v, asso_id: asso.id })), { onConflict: "asso_id,email" })
      : await supabase.from("materiels").insert((valeurs as Materiel[]).map((v) => ({ ...v, asso_id: asso.id })));
  if (error) {
    return { ok: false, message: schemaAbsent(error) ? "Ce module n’est pas encore activé." : "L’enregistrement a échoué, rien n’a été importé." };
  }
  revalidatePath(type === "adhesions" ? "/adhesions" : "/materiel");
  return { ok: true, message: `${valeurs.length} ligne(s) importée(s), ${analyse.lignes.length - valeurs.length} ignorée(s).` };
}
