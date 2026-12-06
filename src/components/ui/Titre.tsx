import type { ReactNode } from "react";
import { langue } from "@/i18n/serveur";
import { traduire } from "@/i18n";
import { TitreBase } from "./TitreBase";

type PropsTitre = Parameters<typeof TitreBase>[0];

/** En-tête de page traduit : les titres et sous-titres en texte simple suivent la langue choisie. Serveur uniquement (le client utilise TitreBase). */
export async function Titre(props: PropsTitre) {
  const lang = await langue();
  const t = (v: ReactNode) => (typeof v === "string" ? traduire(v, lang) : v);
  return <TitreBase {...props} sousTitre={t(props.sousTitre)}>{t(props.children)}</TitreBase>;
}
