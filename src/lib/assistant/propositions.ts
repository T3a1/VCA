/** Actions que l'assistant peut préparer à partir d'une phrase libre. Rien n'est écrit avant la confirmation de l'utilisateur. */
export type TypeAction = "tache" | "annonce" | "reunion";

export type Proposition =
  | {
      type: "tache";
      titre: string;
      echeance: string | null;
      responsableId: string | null;
      responsableNom: string | null;
      /** Rempli par le serveur pour la carte de confirmation : membres possibles si le nom cité est ambigu, tâche existante proche. */
      candidats?: { id: string; nom: string }[];
      doublon?: string | null;
    }
  | { type: "annonce"; titre: string; message: string }
  | { type: "reunion"; titre: string; debut: string; lieu: string | null };

export const TYPES: TypeAction[] = ["tache", "annonce", "reunion"];

export const LIBELLES: Record<TypeAction, string> = { tache: "Créer une tâche", annonce: "Publier une annonce", reunion: "Préparer une réunion" };

const FORME: Record<TypeAction, string> = {
  tache: '{"titre": string, "echeance": "AAAA-MM-JJ" ou "", "responsable": prénom ou nom cité ou ""}',
  annonce: '{"titre": string court, "message": string rédigé et prêt à publier}',
  reunion: '{"titre": string, "debut": "AAAA-MM-JJTHH:mm", "lieu": string ou ""}',
};

/** Consigne donnée au modèle : un objet JSON, rien d'autre, et ne jamais inventer ce qui n'est pas dit. */
export const consigne = (type: TypeAction) =>
  `Tu prépares une action pour une association étudiante à partir d'une phrase libre. Réponds UNIQUEMENT par un objet JSON : ${FORME[type]}. ` +
  `Utilise la date de référence pour résoudre « demain », « vendredi », etc. (prochaine occurrence). Laisse vide ce qui n'est pas dit : n'invente rien.`;

const chaine = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_HEURE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Premier objet JSON d'un texte (le modèle peut l'entourer de ```), ou null. */
export function extraireJson(brut: string): Record<string, unknown> | null {
  const debut = brut.indexOf("{");
  const fin = brut.lastIndexOf("}");
  if (debut < 0 || fin <= debut) return null;
  try {
    const o = JSON.parse(brut.slice(debut, fin + 1));
    return o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Valide une proposition (venue du modèle ou renvoyée par le navigateur) ; null si elle est inutilisable. */
export function validerProposition(type: string, o: Record<string, unknown>): Proposition | null {
  const titre = chaine(o.titre, 200);
  if (!titre) return null;
  if (type === "tache") {
    const echeance = chaine(o.echeance, 10);
    return {
      type,
      titre,
      echeance: DATE.test(echeance) ? echeance : null,
      responsableId: /^[0-9a-f-]{36}$/i.test(chaine(o.responsableId, 36)) ? chaine(o.responsableId, 36) : null,
      responsableNom: chaine(o.responsableNom ?? o.responsable, 80) || null,
    };
  }
  if (type === "annonce") {
    const message = chaine(o.message, 2000);
    return message ? { type, titre, message } : null;
  }
  if (type === "reunion") {
    const debut = chaine(o.debut, 16);
    return DATE_HEURE.test(debut) ? { type, titre, debut, lieu: chaine(o.lieu, 160) || null } : null;
  }
  return null;
}

export const parserProposition = (type: TypeAction, brut: string): Proposition | null => {
  const o = extraireJson(brut);
  return o ? validerProposition(type, o) : null;
};

/** « @Créer une tâche relancer la mairie » -> action et texte libre ; null si le message ne commence pas par une action. */
export function lireCommande(texte: string): { type: TypeAction; texte: string } | null {
  const t = texte.trim();
  for (const type of TYPES) {
    const nom = `@${LIBELLES[type]}`;
    if (t.toLowerCase().startsWith(nom.toLowerCase())) return { type, texte: t.slice(nom.length).trim() };
  }
  return null;
}
