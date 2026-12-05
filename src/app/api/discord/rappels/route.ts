import { envoyerRappels } from "@/lib/discord/rappels";

/** Cron Vercel quotidien (voir vercel.json). Vercel envoie `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }
  try {
    return Response.json({ data: await envoyerRappels() });
  } catch (erreur) {
    console.error(erreur);
    return Response.json({ error: "Échec des rappels" }, { status: 500 });
  }
}
