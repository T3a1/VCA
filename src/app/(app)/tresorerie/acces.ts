import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";

/** Asso active et droits du compte : lecture bureau/anciens, écriture bureau. */
export async function contexte() {
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const { role } = await requireMember(asso.id);
  return { asso, lit: role === "bureau" || role === "ancien", ecrit: role === "bureau" };
}
