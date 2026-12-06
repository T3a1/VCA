import { attributs, CLE_OPTIONS, type Options } from "./options";

const NOMS = ["data-theme", "data-texte", "data-anim", "data-contraste", "data-interligne", "data-police", "data-liens"] as const;

/** Applique les options sur <html> et les mémorise dans le navigateur. Côté navigateur seulement. */
export function appliquerOptions(o: Options) {
  const a = attributs(o, matchMedia("(prefers-color-scheme: dark)").matches);
  for (const n of NOMS) {
    const v = a[n];
    if (v) document.documentElement.setAttribute(n, v);
    else document.documentElement.removeAttribute(n);
  }
  try {
    localStorage.setItem(CLE_OPTIONS, JSON.stringify(o));
  } catch {
    /* stockage indisponible : le choix vaut pour cette page seulement */
  }
}
