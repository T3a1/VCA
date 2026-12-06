"use server";

import { askClaude, MESSAGE_QUOTA, QuotaError, searchChunks } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { MODELES, type TypeModele } from "./types";

const SYSTEM = (asso: string) => `Tu rédiges des courriers pour l'association étudiante « ${asso} », en français, dans un ton courtois et professionnel.
Utilise les extraits fournis (historique, tarifs, contacts, usages) quand ils sont pertinents et cite les faits tels quels ; n'invente aucun chiffre, date, nom ni adresse.
Quand une information manque, laisse un champ à compléter entre crochets, ex. [date de l'événement]. Ne mets jamais de mot de passe ni d'IBAN.
Format : une ligne « Objet : … », une ligne vide, le corps du courrier (formule d'appel, 3 à 5 courts paragraphes, formule de politesse), puis la signature « [Prénom Nom], [poste], ${asso} ».`;

export async function genererCourrier(type: TypeModele, details: string): Promise<{ texte?: string; error?: string }> {
  const modele = MODELES[type];
  if (!modele) return { error: "Modèle inconnu." };
  const precisions = details.trim().slice(0, 1000);
  try {
    const asso = await getAssoActive();
    const m = await requireMember(asso?.id);
    if (!m.assoId) return { error: "Choisis d'abord une asso." };
    const chunks = (await searchChunks(m.assoId, `${modele.requete} ${precisions}`.trim(), m.role, 6)).filter((c) => c.similarity >= 0.58);
    const extraits = chunks.length
      ? chunks.map((c, i) => `[${i + 1}] (${c.titre})\n${c.contenu}`).join("\n\n")
      : "(aucun extrait pertinent : utilise des champs à compléter)";
    const texte = await askClaude({
      system: SYSTEM(asso?.nom ?? "l'association"),
      maxTokens: 900,
      messages: [
        {
          role: "user",
          content: `Rédige ${modele.consigne}, adressée à ${modele.destinataire}.\nPrécisions de l'utilisateur : ${precisions || "aucune"}\n\nExtraits de la mémoire de l'asso :\n\n${extraits}`,
        },
      ],
    });
    return { texte: texte.trim() };
  } catch (e) {
    return { error: e instanceof QuotaError ? MESSAGE_QUOTA : "La rédaction est indisponible, réessaie dans un instant." };
  }
}
