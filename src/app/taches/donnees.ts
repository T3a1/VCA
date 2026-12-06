import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";

/** Membre connecté, dans l'asso choisie dans le sélecteur. */
export async function contexte() {
  const asso = await getAssoActive();
  const membre = await requireMember(asso?.id);
  return {
    membre,
    assoId: membre.assoId,
    assoNom: asso?.nom ?? null,
    gere: membre.role === "bureau" || membre.role === "admin_espace",
  };
}

export { STATUTS, type Statut } from "./statuts";
