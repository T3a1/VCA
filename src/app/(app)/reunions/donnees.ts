import { getCurrentMember, requireMember, type CurrentMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";

const bureau = (m: CurrentMember) => m.role === "bureau" || m.role === "admin_espace";

/** Membre connecté, dans l'asso choisie dans le sélecteur. */
export async function contexte() {
  const asso = await getAssoActive();
  const membre = await requireMember(asso?.id);
  return { membre, assoId: membre.assoId, assoNom: asso?.nom ?? null, ecrit: bureau(membre) };
}

export async function peutEcrire(assoId: string): Promise<boolean> {
  const membre = await getCurrentMember(assoId);
  return !!membre && bureau(membre);
}
