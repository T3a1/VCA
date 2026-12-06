import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { nettoyer } from "@/lib/recherche/texte";
import { chercher } from "../donnees";

/** Résultats de la palette. En GET : la limite de fréquence des envois ne s'applique pas à la frappe. */
export async function GET(request: Request) {
  const q = nettoyer(new URL(request.url).searchParams.get("q") ?? "");
  const asso = await getAssoActive();
  const membre = await requireMember(asso?.id);
  const sections = asso && q.length >= 2 ? await chercher(asso, q, membre) : [];
  return Response.json(sections, { headers: { "Cache-Control": "no-store" } });
}
