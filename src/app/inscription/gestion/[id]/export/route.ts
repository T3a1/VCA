import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "@/app/(app)/evenements/donnees";
import { versCsv } from "../../../csv";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireMember();
  const evenement = await lireEvenement((await params).id);
  if (!evenement || !(await gereEvenement(evenement))) return new Response("Introuvable", { status: 404 });
  const { data, error } = await (await createClient())
    .from("inscriptions")
    .select("nom, email, created_at")
    .eq("evenement_id", evenement.id)
    .order("created_at");
  if (error) return new Response("Export indisponible", { status: 500 });
  const lignes = data.map((i) => [i.nom, i.email, new Date(i.created_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })]);
  return new Response(versCsv([["Nom", "Email", "Inscrit le"], ...lignes]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="participants.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
