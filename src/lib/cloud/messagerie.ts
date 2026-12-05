/** Exports Slack et mails .eml : lecture pure, sans dépendance, utilisable côté navigateur et serveur. */
export type Message = { date: string; heure: string; auteur: string; contenu: string };

export type MessageSlack = {
  type?: string;
  subtype?: string;
  ts?: string;
  user?: string;
  username?: string;
  user_profile?: { real_name?: string };
  text?: string;
};

/** Noms des comptes depuis `users.json`. */
export function nomsSlack(users: { id?: string; name?: string; real_name?: string; profile?: { real_name?: string } }[]) {
  return new Map(users.map((u) => [u.id ?? "", u.profile?.real_name || u.real_name || u.name || "inconnu"]));
}

/** Mentions, liens et entités de Slack remis en texte lisible. */
export const texteSlack = (texte: string, noms: Map<string, string> = new Map()) =>
  texte
    .replace(/<@(\w+)(\|[^>]*)?>/g, (_, id) => `@${noms.get(id) ?? id}`)
    .replace(/<#\w+\|([^>]*)>/g, "#$1")
    .replace(/<([^>|]+)\|([^>]+)>/g, "$2 ($1)")
    .replace(/<((?:https?|mailto):[^>]+)>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Tableau d'un fichier journalier Slack ; les messages système sont écartés. */
export function messagesSlack(liste: MessageSlack[]): Message[] {
  return liste
    .filter((m) => m?.type === "message" && m.text?.trim() && !/^(channel|group)_/.test(m.subtype ?? ""))
    .map((m) => {
      const instant = new Date(Number(m.ts) * 1000);
      const iso = Number.isNaN(instant.getTime()) ? "" : instant.toISOString();
      return {
        date: iso.slice(0, 10),
        heure: iso.slice(11, 16),
        auteur: m.user_profile?.real_name || m.username || m.user || "inconnu",
        contenu: texteSlack(m.text!.trim()),
      };
    });
}

// ----- Mails -----

/** Chaîne « un caractère par octet » vers texte, selon le jeu de caractères annoncé. */
function decoder(binaire: string, charset = "utf-8") {
  const octets = Uint8Array.from(binaire, (c) => c.charCodeAt(0) & 0xff);
  try {
    return new TextDecoder(charset).decode(octets);
  } catch {
    return new TextDecoder("utf-8").decode(octets);
  }
}

const qp = (s: string) => s.replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));

/** En-têtes encodés `=?utf-8?B?…?=`. */
const motsEncodes = (s: string) =>
  s
    .replace(/(\?=)\s+(?==\?)/g, "$1")
    .replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (_, charset, mode, contenu) => {
      try {
        return decoder(mode.toUpperCase() === "B" ? atob(contenu) : qp(contenu.replace(/_/g, " ")), charset);
      } catch {
        return contenu;
      }
    });

function separer(partie: string) {
  const fin = partie.search(/\n\n/);
  const tete = (fin < 0 ? partie : partie.slice(0, fin)).replace(/\n[ \t]+/g, " ");
  const entetes = new Map<string, string>();
  for (const ligne of tete.split("\n")) {
    const deux = ligne.indexOf(":");
    if (deux > 0) entetes.set(ligne.slice(0, deux).toLowerCase(), ligne.slice(deux + 1).trim());
  }
  return { entetes, corps: fin < 0 ? "" : partie.slice(fin + 2) };
}

/** Texte brut et HTML d'une partie MIME, pièces jointes ignorées. */
function parties(partie: string, profondeur = 0): { texte: string[]; html: string[] } {
  const { entetes, corps } = separer(partie);
  const type = entetes.get("content-type") ?? "text/plain";
  const resultat = { texte: [] as string[], html: [] as string[] };
  if (/^\s*attachment/i.test(entetes.get("content-disposition") ?? "")) return resultat;

  const frontiere = /boundary="?([^";]+)"?/i.exec(type)?.[1];
  if (/^multipart\//i.test(type) && frontiere && profondeur < 5) {
    // Le préambule et l'épilogue encadrent les parties.
    for (const morceau of corps.split(`--${frontiere}`).slice(1)) {
      if (morceau.startsWith("--")) break;
      const sous = parties(morceau.replace(/^\n/, ""), profondeur + 1);
      resultat.texte.push(...sous.texte);
      resultat.html.push(...sous.html);
    }
    return resultat;
  }
  if (!/^text\//i.test(type)) return resultat;

  const encodage = (entetes.get("content-transfer-encoding") ?? "").toLowerCase();
  let binaire = corps;
  if (encodage === "base64") binaire = atob(corps.replace(/[^A-Za-z0-9+/=]/g, ""));
  if (encodage === "quoted-printable") binaire = qp(corps.replace(/=\n/g, ""));
  const texte = decoder(binaire, /charset="?([^";]+)"?/i.exec(type)?.[1]);
  (/^text\/html/i.test(type) ? resultat.html : resultat.texte).push(texte);
  return resultat;
}

const sansBalises = (html: string) =>
  html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/h\d)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** `octets` du fichier .eml : texte « objet, expéditeur, destinataire, corps » et date du mail. */
export function lireMail(octets: Uint8Array): { texte: string; date: string | null } {
  const brut = Array.from(octets, (o) => String.fromCharCode(o)).join("").replace(/\r\n?/g, "\n");
  const { entetes } = separer(brut);
  const contenu = parties(brut);
  const corps = contenu.texte.join("\n\n").trim() || sansBalises(contenu.html.join("\n\n")).trim();
  // Les en-têtes non encodés peuvent contenir de l'UTF-8 brut.
  const entete = (nom: string) => motsEncodes(decoder(entetes.get(nom) ?? ""));
  const lignes = [
    ["Objet", entete("subject")],
    ["De", entete("from")],
    ["À", entete("to")],
    ["Date", entete("date")],
  ].filter(([, valeur]) => valeur);
  if (!corps && lignes.length === 0) return { texte: "", date: null };
  const instant = new Date(entetes.get("date") ?? "");
  return {
    texte: `${lignes.map(([nom, valeur]) => `${nom} : ${valeur}`).join("\n")}\n\n${corps}`,
    date: Number.isNaN(instant.getTime()) ? null : instant.toISOString().slice(0, 10),
  };
}
