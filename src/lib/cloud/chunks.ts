const TAILLE = 1200;
const RECOUVREMENT = 200;

/** Découpe un texte en morceaux qui se recouvrent, coupés de préférence en fin de ligne ou de phrase. */
export function decouper(texte: string): string[] {
  const morceaux: string[] = [];
  let debut = 0;

  while (debut < texte.length) {
    let fin = Math.min(debut + TAILLE, texte.length);
    if (fin < texte.length) {
      const fenetre = texte.slice(debut, fin);
      const coupure = [fenetre.lastIndexOf("\n"), fenetre.lastIndexOf(". "), fenetre.lastIndexOf(" ")].find(
        (position) => position > TAILLE / 2,
      );
      if (coupure !== undefined) fin = debut + coupure + 1;
    }

    const morceau = texte.slice(debut, fin).trim();
    if (morceau) morceaux.push(morceau);
    if (fin >= texte.length) break;

    // Reprend au début d'un mot pour ne pas commencer au milieu.
    const espace = texte.slice(fin - RECOUVREMENT, fin).search(/\s/);
    debut = espace === -1 ? fin : fin - RECOUVREMENT + espace + 1;
  }

  return morceaux;
}
