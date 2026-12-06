import { lireNotifications } from "../donnees";

/** Liste des notifications de l'asso active, pour le panneau de l'en-tête. */
export async function GET() {
  const { asso, notifications } = await lireNotifications();
  return Response.json({ asso: asso?.nom ?? null, notifications }, { headers: { "Cache-Control": "private, no-store" } });
}
