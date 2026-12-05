import type { Instrumentation } from "next";
import { ligneErreur } from "@/lib/erreurs/journal";

export const onRequestError: Instrumentation.onRequestError = (erreur, requete, contexte) => {
  console.error(ligneErreur(erreur, requete, contexte.routePath));
};
