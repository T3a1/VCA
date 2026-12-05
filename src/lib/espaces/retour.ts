// Pages qui restent valables après un changement d'asso (sans paramètre ni identifiant).
const PAGES = [
  "/accueil",
  "/notifications/centre",
  "/recherche",
  "/compte",
  "/cloud",
  "/cloud/acces",
  "/wiki",
  "/assistant",
  "/evenements",
  "/calendrier",
  "/calendrier/obligations",
  "/passation",
  "/passation/cloture",
];

/**
 * Où revenir après un changement d'asso, d'après le Referer ; seuls des chemins internes connus sortent.
 * `null` : la page courante est dans /espaces, l'appelant ouvre la page de la nouvelle asso.
 */
export function pageApresChangement(referer: string | null): string | null {
  let chemin = "";
  try {
    chemin = new URL(referer ?? "").pathname;
  } catch {
    return "/accueil";
  }
  if (chemin === "/espaces" || chemin.startsWith("/espaces/")) return null;
  if (PAGES.includes(chemin)) return chemin;
  // Fiche ou événement d'une autre asso : on remonte à la liste du module.
  const racine = `/${chemin.split("/")[1]}`;
  return PAGES.includes(racine) ? racine : "/accueil";
}
