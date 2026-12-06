import { COOKIE_LANGUE, langueValide, type Lang } from "./index";

/** Langue choisie par le visiteur (cookie), français par défaut. Serveur uniquement. L'import dynamique garde `next/headers` hors des paquets client (les composants partagés passent par le barrel `ui`). */
export async function langue(): Promise<Lang> {
  const { cookies } = await import("next/headers");
  return langueValide((await cookies()).get(COOKIE_LANGUE)?.value);
}
