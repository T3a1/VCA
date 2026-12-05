/** Mots (sans accents) qui rattachent un chemin à un poste. `null` = dossier commun. */
const MOTS: [string | null, RegExp][] = [
  ["tresorier", /\b(treso|compta|budget|facture|devis|banque|subvention|cotisation|remboursement)/],
  ["president", /\b(presid|statuts|prefecture|convention|assurance)/],
  ["secretaire", /\b(secretar|secretaire|compte[ -]rendu|cr\b|pv\b|ag\b|reunion|adhesion)/],
  ["communication", /\b(comm\b|communication|affiche|visuel|reseaux|presse|instagram|newsletter|logo)/],
  ["respo_event", /\b(event|evenement|gala|soiree|tournoi|festival|traiteur|planning)/],
  [null, /\b(commun\b|general|public)/],
];

const simplifier = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[_.]+/g, " ");

/**
 * Poste déduit du chemin dans une archive, ou `undefined` si rien ne le désigne.
 * Les dossiers priment sur le nom du fichier, le plus proche du fichier d'abord.
 */
export function posteDuChemin(chemin: string): string | null | undefined {
  const segments = chemin.split("/").filter(Boolean);
  const nom = segments.pop() ?? "";
  for (const segment of [...segments.reverse(), nom]) {
    const trouve = MOTS.find(([, motif]) => motif.test(simplifier(segment)));
    if (trouve) return trouve[0];
  }
  return undefined;
}
