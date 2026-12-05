export type TypeMasque = "secret" | "mot_de_passe" | "email" | "iban" | "carte" | "telephone" | "manuel";

export type Masquage = {
  texte: string;
  maskedCount: number;
  /** Nombre d'éléments masqués par type. Ne contient jamais les valeurs d'origine. */
  rapport: Partial<Record<TypeMasque, number>>;
};

const ETIQUETTES: Record<TypeMasque, string> = {
  secret: "[SECRET MASQUÉ]",
  mot_de_passe: "[MOT DE PASSE MASQUÉ]",
  email: "[EMAIL MASQUÉ]",
  iban: "[IBAN MASQUÉ]",
  carte: "[CARTE MASQUÉE]",
  telephone: "[TÉLÉPHONE MASQUÉ]",
  manuel: "[PASSAGE MASQUÉ]",
};

const LIBELLES: Record<TypeMasque, string> = {
  secret: "Secrets et clés",
  mot_de_passe: "Mots de passe",
  email: "Emails",
  iban: "IBAN",
  carte: "Cartes bancaires",
  telephone: "Téléphones",
  manuel: "Masqués à la main",
};

/** Rapport d'un document, relu depuis les étiquettes de son texte masqué. */
export function rapportMasques(texte: string): { libelle: string; nombre: number }[] {
  return (Object.keys(ETIQUETTES) as TypeMasque[])
    .map((type) => ({ libelle: LIBELLES[type], nombre: texte.split(ETIQUETTES[type]).length - 1 }))
    .filter((ligne) => ligne.nombre > 0);
}

type Regle = {
  type: TypeMasque;
  motif: RegExp;
  /** Si le motif a un groupe, il est conservé devant l'étiquette (ex : « mdp : »). */
  prefixe?: boolean;
  valide?: (valeur: string) => boolean;
};

// L'ordre compte : les motifs les plus spécifiques passent en premier.
const REGLES: Regle[] = [
  { type: "secret", motif: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g },
  { type: "secret", motif: /https:\/\/(?:\w+\.)?discord(?:app)?\.com\/api\/webhooks\/\S+/g },
  {
    type: "secret",
    motif:
      /\b(?:sk-[\w-]{16,}|sk_(?:live|test)_\w{16,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|xox[abprs]-[\w-]{10,}|re_\w{20,}|eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}|[MNO][\w-]{23,}\.[\w-]{6}\.[\w-]{27,})/g,
  },
  {
    type: "secret",
    prefixe: true,
    motif: /((?:api[ _-]?key|clé api|token|jeton|secret|client[ _-]secret)["']?\s*[:=]\s*["']?)[^\s"',;]{8,}/gi,
  },
  {
    type: "mot_de_passe",
    prefixe: true,
    // « mdp : x », « Mot de passe Instagram = x », « le code wifi est x ».
    // Un mot simple suivi d'un autre mot est une phrase, pas une valeur (« mot de passe : utiliser… »).
    motif:
      /((?<![\p{L}])(?:mots? de passe|mdp|password|passwd|pwd|code (?:wi-?fi|d['’]accès|pin|secret|alarme)|digicode)(?![\p{L}])(?:[^\n:=.!?]{0,30}?(?::|=)|(?: [\p{L}'’-]+){0,2}? (?:est|c['’]est))[ \t]*["'«]?[ \t]*)(?![\p{L}]\p{Ll}*[ \t]+\p{L})[^\s"'»]*[^\s"'».,;?)]/giu,
  },
  { type: "email", motif: /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.\p{L}{2,}/gu },
  {
    type: "iban",
    motif: /\b[A-Z]{2}\d{2}(?:[  ]?[A-Z0-9]{4}){2,7}(?:[  ]?[A-Z0-9]{1,3})?\b/g,
    valide: (v) => v.replace(/\D/g, "").length >= 10,
  },
  { type: "carte", motif: /\b(?:\d[ -]?){12,18}\d\b/g, valide: luhn },
  {
    type: "telephone",
    motif: /(?<![\w+])(?:(?:\+|00)33[ .-]?(?:\(0\)[ .-]?)?|0)[1-9](?:[ .-]?\d{2}){4}(?!\d)/g,
  },
];

function luhn(valeur: string): boolean {
  const chiffres = valeur.replace(/\D/g, "");
  let somme = 0;
  for (let i = 0; i < chiffres.length; i++) {
    let n = Number(chiffres[chiffres.length - 1 - i]);
    if (i % 2 === 1) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
    somme += n;
  }
  return somme % 10 === 0;
}

/**
 * Masque les données sensibles d'un texte avant stockage ou indexation.
 * `termes` : passages ajoutés à la relecture (2 caractères minimum, casse ignorée).
 */
export function masquer(texte: string, termes: string[] = []): Masquage {
  const rapport: Masquage["rapport"] = {};
  let maskedCount = 0;

  for (const { type, motif, prefixe, valide } of REGLES) {
    texte = texte.replace(motif, (trouve: string, groupe: unknown) => {
      if (valide && !valide(trouve)) return trouve;
      const debut = prefixe ? String(groupe) : "";
      // Déjà masqué par une règle précédente.
      if (trouve.slice(debut.length).startsWith("[")) return trouve;
      rapport[type] = (rapport[type] ?? 0) + 1;
      maskedCount++;
      return debut + ETIQUETTES[type];
    });
  }

  // Les plus longs d'abord, pour qu'un terme inclus dans un autre ne le découpe pas.
  for (const terme of termes.map((t) => t.trim()).sort((a, b) => b.length - a.length)) {
    if (terme.length < 2) continue;
    const motif = new RegExp(terme.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
    // La capture du split isole les étiquettes déjà posées : on ne masque jamais dedans.
    texte = texte
      .split(/(\[[A-ZÀ-Ü ]+MASQUÉE?\])/)
      .map((morceau, i) =>
        i % 2
          ? morceau
          : morceau.replace(motif, () => {
              rapport.manuel = (rapport.manuel ?? 0) + 1;
              maskedCount++;
              return ETIQUETTES.manuel;
            }),
      )
      .join("");
  }

  return { texte, maskedCount, rapport };
}
