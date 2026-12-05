// Logique pure : le bilan rédigé en markdown, tel qu'il entre dans la mémoire.

export const CHAMPS = [
  ["participants", "Nombre de participants"],
  ["recettes", "Recettes (€)"],
  ["depenses", "Dépenses (€)"],
  ["reussites", "Ce qui a bien marché"],
  ["difficultes", "Ce qui a coincé"],
  ["lecons", "Leçons pour la prochaine fois"],
] as const;

export type Saisie = Record<(typeof CHAMPS)[number][0], string>;

export const nombre = (v: string) => {
  const n = Number(v.replace(",", ".").replace(/\s/g, ""));
  return v.trim() && Number.isFinite(n) && n >= 0 ? n : null;
};

export function redigerBilan(e: { titre: string; lieu: string | null; asso: string; quand: string }, s: Saisie) {
  const recettes = nombre(s.recettes);
  const depenses = nombre(s.depenses);
  const chiffres = [
    nombre(s.participants) !== null && `- Participants : ${nombre(s.participants)}`,
    recettes !== null && `- Recettes : ${recettes} €`,
    depenses !== null && `- Dépenses : ${depenses} €`,
    recettes !== null && depenses !== null && `- Solde : ${Math.round((recettes - depenses) * 100) / 100} €`,
  ].filter(Boolean);
  const section = (titre: string, texte: string) => texte.trim() && `## ${titre}\n\n${texte.trim()}`;
  return [
    `# Bilan de l'événement « ${e.titre} »`,
    `Association : ${e.asso}\nDate : ${e.quand}${e.lieu ? `\nLieu : ${e.lieu}` : ""}`,
    chiffres.length > 0 && `## Chiffres\n\n${chiffres.join("\n")}`,
    section("Ce qui a bien marché", s.reussites),
    section("Ce qui a coincé", s.difficultes),
    section("Leçons pour la prochaine fois", s.lecons),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const nomDuBilan = (titre: string, debut: string) =>
  `Bilan ${titre.replace(/[\\/]/g, "-").slice(0, 80)} ${debut.slice(0, 10)}.md`;
