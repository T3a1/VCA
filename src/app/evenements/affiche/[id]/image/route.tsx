import { requireMember } from "@/lib/auth";
import { lireEvenement } from "../../../donnees";
import { affiche, TONS, type Ton } from "../../rendu";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireMember();
  const e = await lireEvenement((await params).id);
  if (!e) return new Response("Événement introuvable", { status: 404 });
  const query = new URL(request.url).searchParams;
  const demande = query.get("ton") ?? "";
  const ton: Ton = Object.hasOwn(TONS, demande) ? (demande as Ton) : "terracotta";
  const entetes: Record<string, string> = { "Cache-Control": "private, no-store" };
  if (query.get("telecharger") === "1") entetes["Content-Disposition"] = `attachment; filename="affiche-${e.debut.slice(0, 10)}.png"`;
  return affiche({ ...e, asso: e.assos?.nom ?? null }, ton, entetes);
}
