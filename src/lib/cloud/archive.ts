import { SOURCES, TAILLE_MAX } from "./fichiers";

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
