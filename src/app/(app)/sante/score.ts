export type Faits = {
  passations: number;
  etapes: number;
  etapesFaites: number;
  fiches: number;
  accesTotal: number;
  accesTransferes: number;
  retards: number;
  documents: number;
  wiki: number;
};

export type Point = { titre: string; gain: number; href: string };

/** Score sur 100 : chaque critère manquant devient un point à traiter, avec ce qu'il rapporterait. */
export function score(f: Faits) {
  const criteres = [
    { max: 30, part: f.etapes ? f.etapesFaites / f.etapes : 0, titre: f.passations ? `Terminer la checklist (${f.etapes - f.etapesFaites} étapes)` : "Lancer une passation", href: "/passation" },
    { max: 15, part: f.passations ? Math.min(1, f.fiches / f.passations) : 0, titre: "Rédiger les fiches de poste", href: "/passation" },
    { max: 20, part: f.accesTotal ? f.accesTransferes / f.accesTotal : 0, titre: f.accesTotal ? `Transférer ${f.accesTotal - f.accesTransferes} accès` : "Recenser les accès", href: "/cloud/acces" },
    { max: 15, part: f.retards ? 0 : 1, titre: `Régler ${f.retards} obligation(s) en retard`, href: "/calendrier/obligations" },
    { max: 10, part: Math.min(1, f.documents / 5), titre: "Déposer les documents clés (au moins 5)", href: "/cloud" },
    { max: 10, part: Math.min(1, f.wiki / 3), titre: "Remplir le wiki (au moins 3 fiches)", href: "/wiki" },
  ];
  const points: Point[] = criteres
    .map((c) => ({ titre: c.titre, href: c.href, gain: Math.round(c.max * (1 - c.part)) }))
    .filter((p) => p.gain > 0)
    .sort((a, b) => b.gain - a.gain);
  return { total: Math.round(criteres.reduce((n, c) => n + c.max * c.part, 0)), points };
}
