"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { basculer, COOKIE_TUILES, deplacer, ecrireTuiles, lireTuiles, TUILES, type IdTuile } from "@/lib/accueil/tuiles";

/** Réglage de l'accueil d'un membre : « haut:id », « bas:id » ou « masquer:id ». Rien d'autre n'est lu. */
export async function personnaliserAccueil(formData: FormData) {
  const jar = await cookies();
  let etat = lireTuiles(jar.get(COOKIE_TUILES)?.value);
  const [geste, id] = String(formData.get("geste") ?? "").split(":");
  const tuile = TUILES.find((t) => t.id === id)?.id as IdTuile | undefined;
  if (tuile) {
    if (geste === "haut") etat = deplacer(etat, tuile, -1);
    else if (geste === "bas") etat = deplacer(etat, tuile, 1);
    else if (geste === "masquer") etat = basculer(etat, tuile);
  }
  if (formData.get("geste") === "reinitialiser") jar.delete(COOKIE_TUILES);
  else jar.set(COOKIE_TUILES, ecrireTuiles(etat), { path: "/", maxAge: 365 * 24 * 3600, sameSite: "lax" });
  redirect("/accueil?perso=1");
}

/** Enregistre l'accueil tel qu'il vient d'être arrangé : ordre complet, tuiles retirées et largeurs. Tout ce qui est inconnu est ignoré. */
export async function enregistrerAccueil(ordre: string[], masquees: string[], tailles: Record<string, number>): Promise<void> {
  const brut = `${ordre.slice(0, 20).join(",")}|${masquees.slice(0, 20).join(",")}|${Object.entries(tailles).slice(0, 20).map(([id, n]) => `${id}:${n}`).join(",")}`;
  (await cookies()).set(COOKIE_TUILES, ecrireTuiles(lireTuiles(brut)), { path: "/", maxAge: 365 * 24 * 3600, sameSite: "lax" });
}

export async function reinitialiserAccueil(): Promise<void> {
  (await cookies()).delete(COOKIE_TUILES);
}
