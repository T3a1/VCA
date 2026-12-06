"use server";

import { revalidatePath } from "next/cache";
import { getAssoActive } from "@/lib/espaces";
import { basculerExtension, enregistrerExtension, retirerExtension, type Resultat } from "@/lib/extensions/serveur";

/** Les actions travaillent toujours sur l'asso active du compte : l'identifiant n'est jamais lu du formulaire. */
async function asso() {
  return (await getAssoActive())?.id ?? null;
}

const fin = (r: Resultat): Resultat => {
  if (r.ok) revalidatePath("/modules/extensions");
  return r;
};

export async function enregistrer(_precedent: Resultat | null, donnees: FormData): Promise<Resultat> {
  const assoId = await asso();
  if (!assoId) return { ok: false, erreur: "Aucune association active." };
  return fin(await enregistrerExtension(assoId, String(donnees.get("extension")), (n) => String(donnees.get(n) ?? "")));
}

export async function basculer(donnees: FormData): Promise<Resultat> {
  const assoId = await asso();
  if (!assoId) return { ok: false, erreur: "Aucune association active." };
  return fin(await basculerExtension(assoId, String(donnees.get("extension")), donnees.get("actif") === "1"));
}

export async function retirer(donnees: FormData): Promise<Resultat> {
  const assoId = await asso();
  if (!assoId) return { ok: false, erreur: "Aucune association active." };
  return fin(await retirerExtension(assoId, String(donnees.get("extension"))));
}
