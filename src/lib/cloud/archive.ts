import { SOURCES, TAILLE_MAX } from "./fichiers";
import { nomsSlack, texteSlack, type MessageSlack } from "./messagerie";

/** Texte par fichier produit : sous la limite d'indexation d'un document. */
const BLOC_SLACK = 300_000;
const JOUR_SLACK = /([^/]+)\/\d{4}-\d{2}-\d{2}\.json$/;

export const ARCHIVE_MAX = 50 * 1024 * 1024;
/** Au-delà, la limite de fréquence des envois serait atteinte. */
export const FICHIERS_MAX = 80;

/** Ouvre un ZIP dans le navigateur : les fichiers sont ensuite envoyés un par un, comme un dépôt normal. */
export async function ouvrirArchive(archive: File) {
  if (archive.size > ARCHIVE_MAX) throw new Error("Archive trop lourde (50 Mo maximum).");
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await archive.arrayBuffer()).catch(() => {
    throw new Error("Archive illisible ou protégée par mot de passe.");
  });

  const fichiers: { chemin: string; fichier: File }[] = [];
  let ignores = 0;

  // Export Slack : un dossier par canal, un JSON par jour. Regroupés en un document par canal.
  const entrees = Object.values(zip.files).filter((e) => !e.dir && !e.name.startsWith("__MACOSX"));
  const comptes = entrees.find((e) => /(^|\/)users\.json$/.test(e.name));
  const slack = Boolean(comptes) && entrees.some((e) => JOUR_SLACK.test(e.name));
  if (slack) {
    const lire = async (e: (typeof entrees)[number]) => {
      try {
        const json = JSON.parse(await e.async("string"));
        return Array.isArray(json) ? json : [];
      } catch {
        ignores++;
        return [];
      }
    };
    const noms = nomsSlack(await lire(comptes!));
    const canaux = new Map<string, MessageSlack[]>();
    for (const e of entrees.sort((a, b) => a.name.localeCompare(b.name))) {
      const canal = JOUR_SLACK.exec(e.name)?.[1];
      if (!canal) continue;
      const messages = ((await lire(e)) as MessageSlack[]).map((m) => ({
        type: m.type,
        subtype: m.subtype,
        ts: m.ts,
        user_profile: { real_name: m.user_profile?.real_name || noms.get(m.user ?? "") || m.username },
        text: texteSlack(m.text ?? "", noms),
      }));
      canaux.set(canal, [...(canaux.get(canal) ?? []), ...messages]);
    }
    for (const [canal, messages] of canaux) {
      let bloc: MessageSlack[] = [];
      let taille = 0;
      let numero = 1;
      const vider = () => {
        if (bloc.length === 0) return;
        const nom = `slack-${canal}${numero > 1 ? `-${numero}` : ""}.json`;
        if (fichiers.length < FICHIERS_MAX) fichiers.push({ chemin: nom, fichier: new File([JSON.stringify(bloc)], nom) });
        else ignores++;
        bloc = [];
        taille = 0;
        numero++;
      };
      for (const message of messages) {
        if (taille > BLOC_SLACK) vider();
        bloc.push(message);
        taille += (message.text?.length ?? 0) + 40;
      }
      vider();
    }
    return { fichiers, ignores };
  }

  for (const entree of Object.values(zip.files)) {
    const parties = entree.name.split("/");
    const nom = parties[parties.length - 1];
    // Dossiers, fichiers cachés et métadonnées macOS.
    if (entree.dir || parties.some((p) => p === "__MACOSX" || p.startsWith("."))) continue;
    const extension = nom.split(".").pop()!.toLowerCase();
    if (!Object.hasOwn(SOURCES, extension) || fichiers.length >= FICHIERS_MAX) {
      ignores++;
      continue;
    }
    const contenu = await entree.async("blob");
    if (contenu.size === 0 || contenu.size > TAILLE_MAX) ignores++;
    else fichiers.push({ chemin: entree.name, fichier: new File([contenu], nom) });
  }
  return { fichiers, ignores };
}
