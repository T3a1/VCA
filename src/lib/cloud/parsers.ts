import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';
import { lireMail, messagesSlack, type Message } from './messagerie.ts';

/** Valeurs de l'enum SQL `source_type` produites par l'import. */
export type SourceType = 'pdf' | 'docx' | 'md' | 'txt' | 'discord' | 'whatsapp';

export type ParsedDocument = {
  source: SourceType;
  texte: string;
  /** Date du dernier message (exports de discussion), format AAAA-MM-JJ. */
  dateDoc: string | null;
};

/** Problème venant du fichier lui-même : le message est destiné à l'utilisateur. */
export class ErreurFichier extends Error {}

/** Au-delà, l'indexation épuiserait le quota d'embeddings. */
export const TEXTE_MAX = 500_000;

export async function parseDocument(fileName: string, data: Uint8Array): Promise<ParsedDocument> {
  if (data.length === 0) throw new ErreurFichier('Ce fichier est vide.');

  let parsed: ParsedDocument;
  try {
    parsed = await lire(fileName, data);
  } catch (cause) {
    if (cause instanceof ErreurFichier) throw cause;
    if (cause instanceof Error && cause.name === 'PasswordException') {
      throw new ErreurFichier('PDF protégé par un mot de passe : retirez la protection puis redéposez-le.');
    }
    throw new ErreurFichier('Fichier corrompu ou illisible : ouvrez-le, enregistrez-le à nouveau puis redéposez-le.', { cause });
  }

  if (!parsed.texte) {
    throw new ErreurFichier(
      parsed.source === 'pdf'
        ? 'Aucun texte dans ce PDF (document scanné ?) : déposez une version avec reconnaissance de texte (OCR).'
        : 'Aucun texte à importer dans ce fichier.',
    );
  }
  if (parsed.texte.length > TEXTE_MAX) {
    throw new ErreurFichier('Document trop long : découpez-le en plusieurs fichiers.');
  }
  return parsed;
}

async function lire(fileName: string, data: Uint8Array): Promise<ParsedDocument> {
  const extension = fileName.split('.').pop()?.toLowerCase();

  switch (extension) {
    case 'pdf': {
      // Copie : pdf.js détache le tampon qu'il reçoit.
      const pdf = await getDocumentProxy(new Uint8Array(data));
      const { text } = await extractText(pdf, { mergePages: false });
      return plain('pdf', text.join('\n\n'));
    }
    case 'docx': {
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(data) });
      return plain('docx', value);
    }
    case 'md':
    case 'markdown':
      return plain('md', decode(data));
    case 'json': {
      const json = decode(data);
      // Slack : un tableau de messages ; Discord : un objet { messages }.
      return json.replace(/^\uFEFF/, '').trimStart().startsWith('[')
        ? conversation('txt', parseSlack(json))
        : conversation('discord', parseDiscord(json));
    }
    case 'eml': {
      const { texte, date } = lireMail(data);
      return { ...plain('txt', texte), dateDoc: date };
    }
    case 'txt': {
      const texte = decode(data);
      const messages = parseWhatsApp(texte);
      return messages.length > 0 ? conversation('whatsapp', messages) : plain('txt', texte);
    }
    default:
      throw new ErreurFichier(`Format non pris en charge : ${fileName}`);
  }
}

function decode(data: Uint8Array): string {
  // Un octet nul trahit un binaire renommé en .txt, .md ou .json.
  if (data.includes(0)) throw new ErreurFichier("Ce fichier n'est pas un fichier texte (contenu binaire).");
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data);
  } catch {
    return new TextDecoder('windows-1252').decode(data); // anciens exports Windows
  }
}

function normalize(texte: string): string {
  return texte
    .replace(/\r\n?/g, '\n')
    .replace(/[‎‏﻿]/g, '')
    .replace(/[  ]/g, ' ')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function plain(source: SourceType, texte: string): ParsedDocument {
  return { source, texte: normalize(texte), dateDoc: null };
}

function conversation(source: SourceType, messages: Message[]): ParsedDocument {
  const texte = messages.map((m) => `[${m.date} ${m.heure}] ${m.auteur}: ${m.contenu}`).join('\n');
  const dates = messages.map((m) => m.date).sort();
  return { source, texte: normalize(texte), dateDoc: dates.at(-1) ?? null };
}

function parseSlack(json: string): Message[] {
  let liste: unknown;
  try {
    liste = JSON.parse(json.replace(/^\uFEFF/, ''));
  } catch {
    throw new ErreurFichier('Export Slack illisible : JSON invalide');
  }
  return messagesSlack(Array.isArray(liste) ? liste : []);
}

type DiscordMessage = {
  timestamp?: string;
  author?: { name?: string; nickname?: string };
  content?: string;
};

/** Export JSON au format DiscordChatExporter (`{ messages: [...] }`). */
function parseDiscord(json: string): Message[] {
  let messages: unknown;
  try {
    messages = JSON.parse(json.replace(/^﻿/, ''))?.messages;
  } catch {
    throw new ErreurFichier('Export Discord illisible : JSON invalide');
  }
  if (!Array.isArray(messages)) {
    throw new ErreurFichier('Export Discord illisible : liste « messages » absente');
  }

  return (messages as DiscordMessage[])
    .filter((m) => m?.content?.trim())
    .map((m) => ({
      date: m.timestamp?.slice(0, 10) ?? '',
      heure: m.timestamp?.slice(11, 16) ?? '',
      auteur: m.author?.nickname || m.author?.name || 'inconnu',
      contenu: m.content!.trim(),
    }));
}

// Android : « 12/01/2026 18:04 - Hugo: … » ; iOS : « [12/01/2026, 18:04:00] Hugo: … »
const WHATSAPP_LINE =
  /^\[?(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4}),?\s+(\d{1,2}):(\d{2})(?::\d{2})?(?:\]\s*|\s+-\s+)(.*)$/;

function parseWhatsApp(texte: string): Message[] {
  const messages: Message[] = [];
  let current: Message | null = null;

  for (const line of normalize(texte).split('\n')) {
    const match = WHATSAPP_LINE.exec(line);
    if (!match) {
      // Suite d'un message sur plusieurs lignes.
      if (current) current.contenu += `\n${line}`;
      continue;
    }

    const [, jour, mois, annee, heure, minute, reste] = match;
    const separator = reste.indexOf(': ');
    if (separator === -1) {
      current = null; // message système (ajout au groupe, chiffrement…)
      continue;
    }

    current = {
      date: `${annee.length === 2 ? `20${annee}` : annee}-${mois.padStart(2, '0')}-${jour.padStart(2, '0')}`,
      heure: `${heure.padStart(2, '0')}:${minute}`,
      auteur: reste.slice(0, separator),
      contenu: reste.slice(separator + 2),
    };
    messages.push(current);
  }

  return messages;
}
