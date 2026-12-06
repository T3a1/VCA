// Score de préparation de la passation : calcul pur, sans accès base (les données sont lues par la page).

export type EntreesPreparation = {
  /** Clés des postes du bureau (ex. "president"). */
  postes: { cle: string; label: string }[];
  /** Postes qui ont un dossier cloud rattaché. */
  postesAvecDossier: string[];
  /** Titres des fiches du wiki. */
  titresWiki: string[];
  /** Nombre de documents du cloud ajoutés depuis moins d'un an. */
  documentsRecents: number;
  obligations: { echeance: string; fait: boolean }[];
  taches: { responsable: boolean; fait: boolean }[];
  /** Accès (banque, réseaux…) et nombre de ceux dont le détenteur n'est plus au bureau. */
  acces?: { total: number; sansRepreneur: number };
  /** Date du jour (AAAA-MM-JJ). */
  aujourdhui: string;
};

export type CriterePreparation = {
  cle: "postes" | "documents" | "obligations" | "taches" | "acces" | "quiz";
  titre: string;
  /** Part atteinte, entre 0 et 1. */
  ratio: number;
  /** À faire pour progresser ; vide si le critère est atteint. */
  action: string;
  href: string;
  lien: string;
};

export type Preparation = { score: number; criteres: CriterePreparation[] };

export const DOCUMENTS_ATTENDUS = 5;
export const FICHES_QUIZ = 3;

const borne = (n: number) => Math.min(1, Math.max(0, n));
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

export function calculerPreparation(e: EntreesPreparation): Preparation {
  const wiki = e.titresWiki.map((t) => t.toLowerCase());
  const sansDocs = e.postes.filter((p) => {
    const avecWiki = wiki.some((t) => t.includes(p.label.toLowerCase()));
    return !e.postesAvecDossier.includes(p.cle) && !avecWiki;
  });
  const retard = e.obligations.filter((o) => !o.fait && o.echeance < e.aujourdhui).length;
  const ouvertes = e.taches.filter((t) => !t.fait);
  const orphelines = ouvertes.filter((t) => !t.responsable).length;

  const ratioPostes = e.postes.length ? 1 - sansDocs.length / e.postes.length : 0;
  const ratioDocs = borne(e.documentsRecents / DOCUMENTS_ATTENDUS);
  const ratioOblig = e.obligations.length ? 1 - retard / e.obligations.length : 0;
  const ratioTaches = ouvertes.length ? 1 - orphelines / ouvertes.length : 1;
  const acces = e.acces ?? { total: 0, sansRepreneur: 0 };
  const ratioAcces = acces.total ? 1 - acces.sansRepreneur / acces.total : 1;
  const ratioQuiz = borne(e.titresWiki.length / FICHES_QUIZ);

  const criteres: CriterePreparation[] = [
    {
      cle: "postes",
      titre: "Postes documentés",
      ratio: ratioPostes,
      action: sansDocs.length ? `Rattache un dossier ou une fiche du wiki à : ${sansDocs.map((p) => p.label).join(", ")}.` : "",
      href: "/cloud",
      lien: "Ouvrir le cloud",
    },
    {
      cle: "documents",
      titre: "Documents récents",
      ratio: ratioDocs,
      action: ratioDocs < 1 ? `Ajoute ${pluriel(DOCUMENTS_ATTENDUS - e.documentsRecents, "document")} récent${DOCUMENTS_ATTENDUS - e.documentsRecents > 1 ? "s" : ""} dans le cloud.` : "",
      href: "/cloud",
      lien: "Ajouter un document",
    },
    {
      cle: "obligations",
      titre: "Obligations à jour",
      ratio: ratioOblig,
      action: !e.obligations.length ? "Aucune obligation suivie : renseigne tes échéances." : retard ? `Mets à jour ${pluriel(retard, "obligation")} en retard.` : "",
      href: "/sante",
      lien: "Voir la santé de l'asso",
    },
    {
      cle: "taches",
      titre: "Tâches attribuées",
      ratio: ratioTaches,
      action: orphelines ? `Attribue un responsable à ${pluriel(orphelines, "tâche")}.` : "",
      href: "/taches",
      lien: "Ouvrir les tâches",
    },
    {
      cle: "acces",
      titre: "Accès transmis",
      ratio: ratioAcces,
      action: acces.sansRepreneur ? `Transfère ${pluriel(acces.sansRepreneur, "accès")} sans repreneur au bureau actuel.` : "",
      href: "/cloud/acces",
      lien: "Transférer les accès",
    },
    {
      cle: "quiz",
      titre: "Quiz disponible",
      ratio: ratioQuiz,
      action: ratioQuiz < 1 ? `Écris au moins ${FICHES_QUIZ} fiches dans le wiki pour que le quiz de prise de poste ait de quoi interroger.` : "",
      href: "/wiki",
      lien: "Ouvrir le wiki",
    },
  ];
  const score = Math.round((criteres.reduce((s, c) => s + borne(c.ratio), 0) / criteres.length) * 100);
  return { score, criteres };
}
