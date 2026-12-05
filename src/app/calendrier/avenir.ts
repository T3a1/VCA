import { messageAlerte, motifConflit } from "@/lib/calendrier/conflits";
import type { Evenement } from "../evenements/donnees";

/** Paires d'événements à venir qui se gênent, tous mois confondus. */
export function conflitsAVenir(evenements: Evenement[]) {
  const futurs = evenements.filter((e) => Date.parse(e.fin) > Date.now());
  return futurs.flatMap((a, i) =>
    futurs.slice(i + 1).flatMap((b) => {
      const autre = { ...b, espace_id: "" };
      const motif = motifConflit(autre, new Date(a.debut), new Date(a.fin), a.lieu);
      return motif ? [{ a, b, motif, message: messageAlerte(autre, motif) }] : [];
    }),
  );
}
