import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';

/** Valeurs de l'enum SQL `source_type` produites par l'import. */
export type SourceType = 'pdf' | 'docx' | 'md' | 'txt' | 'discord' | 'whatsapp';

export type ParsedDocument = {
  source: SourceType;
  texte: string;
  /** Date du dernier message (exports de discussion), format AAAA-MM-JJ. */
  dateDoc: string | null;
};

type Message = { date: string; heure: string; auteur: string; contenu: string };

export async function parseDocument(fileName: string, data: Uint8Array): Promise<ParsedDocument> {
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
    case 'json':
      return conversation('discord', parseDiscord(decode(data)));
    case 'txt': {
      const texte = decode(data);
      const messages = parseWhatsApp(texte);
      return messages.length > 0 ? conversation('whatsapp', messages) : plain('txt', texte);
    }
    default:
      throw new Error(`Format non pris en charge : ${fileName}`);
  }
}

function decode(data: Uint8Array): string {
  return new TextDecoder('utf-8').decode(data);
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
    throw new Error('Export Discord illisible : JSON invalide');
  }
  if (!Array.isArray(messages)) {
    throw new Error('Export Discord illisible : liste « messages » absente');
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
