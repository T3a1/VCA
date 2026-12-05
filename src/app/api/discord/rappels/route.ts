import { enregistrerCommande } from "@/lib/discord";
import { envoyerRappels, journalDesEnvois } from "@/lib/discord/rappels";

/**
 * Cron Vercel quotidien (voir vercel.json). Vercel envoie `Authorization: Bearer $CRON_SECRET`.
 * Pour tester : `?simulation=1&date=AAAA-MM-JJ` (rien n'est envoyé) ; `?journal=1` liste les envois ;
 * `?commandes=1` (ré)enregistre les commandes du bot sur le serveur.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }
  const params = new URL(request.url).searchParams;
  const simulation = params.get("simulation") === "1";
  const date = params.get("date");
  // Une date choisie ne sert qu'à simuler : on n'envoie jamais un rappel « comme si ».
  const maintenant = date ? new Date(`${date}T08:00:00Z`) : new Date();
  if ((date && !simulation) || Number.isNaN(maintenant.getTime())) {
    return Response.json({ error: "date=AAAA-MM-JJ s'utilise avec simulation=1" }, { status: 400 });
  }
  try {
    if (params.get("commandes") === "1") {
      await enregistrerCommande();
      return Response.json({ data: "Commandes enregistrées" });
    }
    const data = params.get("journal") === "1" ? await journalDesEnvois() : await envoyerRappels(maintenant, { simulation });
    return Response.json({ data });
  } catch (erreur) {
    console.error(erreur);
    return Response.json({ error: "Échec des rappels" }, { status: 500 });
  }
}
