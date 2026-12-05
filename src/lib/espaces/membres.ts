export const ROLES_ASSO = { bureau: "Bureau", ancien: "Ancien", membre: "Membre" } as const;

/**
 * Vrai si changer ou retirer ce membre laisserait l'asso sans aucun bureau.
 * `nouveauRole` à null : retrait.
 */
export function laisseSansBureau(
  membres: { id: string; role: string }[],
  id: string,
  nouveauRole: string | null,
): boolean {
  if (nouveauRole === "bureau") return false;
  const bureau = membres.filter((m) => m.role === "bureau");
  return bureau.length === 1 && bureau[0].id === id;
}
