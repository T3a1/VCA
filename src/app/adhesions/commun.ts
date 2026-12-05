import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";

/** Asso active et rôle du compte. La RLS reste la vraie barrière. */
export async function contexte() {
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const membre = await requireMember(asso.id);
  return { asso, ...membre, ecrit: membre.role === "bureau" };
}

export const texte = (f: FormData, nom: string, max = 200) => String(f.get(nom) ?? "").trim().slice(0, max) || null;

export function terminer(erreur: unknown) {
  if (erreur) redirect("/adhesions?erreur=1");
  revalidatePath("/adhesions");
}

/** Table absente tant que la migration du module n'est pas appliquée. */
export const inactif = (code?: string) => code === "PGRST205" || code === "42P01";

export const dateFr = (jour: string) => new Date(jour).toLocaleDateString("fr-FR", { timeZone: "UTC" });

export const aujourdhui = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
