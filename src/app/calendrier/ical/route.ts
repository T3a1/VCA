import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { listerEvenements } from "../../evenements/donnees";
import { versIcal } from "./format";

/** Export .ics des événements visibles : `?asso=<id>` ou `?evenement=<id>` pour restreindre. */
export async function GET(request: Request) {
  const membre = await requireMember((await getAssoActive())?.id);
  const params = new URL(request.url).searchParams;
  const asso = params.get("asso");
  const un = params.get("evenement");
  const evenements = (await listerEvenements(membre.espaceId)).filter(
    (e) => (!asso || e.asso_id === asso) && (!un || e.id === un),
  );
  return new Response(versIcal(evenements), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${un ? "evenement" : "calendrier"}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
