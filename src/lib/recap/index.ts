/** Récap hebdomadaire d'une asso : fonctions pures (aucun accès réseau ni base), testables seules. */

import { lignesFinsMandat } from "../passation/fins-mandat.ts";

export const JOURS_RECAP = 7;
const FUSEAU = "Europe/Paris";
const MAX_PAR_SECTION = 8;
const MAX_DISCORD = 2000;

export type RecapEvenement = { titre: string; debut: string; lieu: string | null };
/** `echeance` : date AAAA-MM-JJ ou null. */
export type RecapTache = { titre: string; echeance: string | null; responsable: string | null };
export type RecapEcheance = { titre: string; echeance: string };

export type RecapMandat = { poste: string; personne: string; fin: string | null };

/** `preavis` : dernier jour pour résilier ou renouveler (échéance moins le préavis). */
export type RecapContrat = { intitule: string; echeance: string; preavis: string };
export type RecapSubvention = { titre: string; echeance: string };

export type EntreesRecap = {
  asso: string;
  evenements: RecapEvenement[];
  taches: RecapTache[];
  echeances: RecapEcheance[];
  /** Mandats du bureau (fin proche ou poste vacant) ; absent si la table n'existe pas. */
  mandats?: RecapMandat[];
  /** Contrats dont le préavis tombe dans la semaine (ou est dépassé avant l'échéance) ; absent si la table n'existe pas. */
  contrats?: RecapContrat[];
  /** Notes de frais en attente de validation ; absent si la table n'existe pas. */
  fraisEnAttente?: number;
  /** Comptes rendus de subvention à remettre ; absent si la table n'existe pas. */
  subventions?: RecapSubvention[];
};

export type Recap = {
  /** Rien à dire cette semaine : on n'envoie pas de message vide. */
  vide: boolean;
  objet: string;
  /** Message Discord (Markdown, 2000 caractères maximum). */
  discord: string;
  /** Texte brut pour le mail. */
  texte: string;
};

/** Jour civil à Paris, au format AAAA-MM-JJ. */
export const jourParis = (d: Date): string => d.toLocaleDateString("sv-SE", { timeZone: FUSEAU });

/** Jour civil à Paris, `jours` après `d`. */
export function plusJours(d: Date, jours: number): string {
  const [a, m, j] = jourParis(d).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, j + jours)).toISOString().slice(0, 10);
}

/** « lun. 8 déc. » pour une date AAAA-MM-JJ. */
export function formaterJour(jour: string): string {
  const [a, m, j] = jour.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(
    new Date(Date.UTC(a, m - 1, j)),
  );
}

function heure(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** Neutralise ce qui déclencherait une mention ou casserait le Markdown dans un titre saisi par un membre. */
const nettoyer = (t: string) => t.replace(/[\r\n]+/g, " ").replace(/@/g, "@\u200b").replace(/[*_`~|>]/g, "").trim();

type Section = { titre: string; lignes: string[] };

function limiter(lignes: string[]): string[] {
  if (lignes.length <= MAX_PAR_SECTION) return lignes;
  return [...lignes.slice(0, MAX_PAR_SECTION), `… et ${lignes.length - MAX_PAR_SECTION} autre(s)`];
}

/**
 * Compose le récap. `aujourdhui` (AAAA-MM-JJ, Paris) sert à repérer les retards.
 * Les listes sont triées par date et tronquées pour tenir dans un message Discord.
 */
export function composerRecap(entrees: EntreesRecap, aujourdhui: string): Recap {
  const evenements = [...entrees.evenements]
    .sort((a, b) => a.debut.localeCompare(b.debut))
    .map(
      (e) =>
        `${formaterJour(jourParis(new Date(e.debut)))} à ${heure(e.debut)} : ${nettoyer(e.titre)}${e.lieu ? ` (${nettoyer(e.lieu)})` : ""}`,
    );

  const echeanceTexte = (jour: string) => (jour < aujourdhui ? `en retard depuis le ${formaterJour(jour)}` : formaterJour(jour));
  const taches = [...entrees.taches]
    .sort((a, b) => (a.echeance ?? "9999").localeCompare(b.echeance ?? "9999"))
    .map(
      (t) =>
        `${t.echeance ? `${echeanceTexte(t.echeance)} : ` : ""}${nettoyer(t.titre)}${t.responsable ? ` (${nettoyer(t.responsable)})` : ""}`,
    );
  const echeances = [...entrees.echeances]
    .sort((a, b) => a.echeance.localeCompare(b.echeance))
    .map((e) => `${echeanceTexte(e.echeance)} : ${nettoyer(e.titre)}`);

  const contrats = [...(entrees.contrats ?? [])]
    .sort((a, b) => a.preavis.localeCompare(b.preavis))
    .map((c) => `préavis ${c.preavis < aujourdhui ? `dépassé depuis le ${formaterJour(c.preavis)}` : `jusqu'au ${formaterJour(c.preavis)}`} (échéance ${formaterJour(c.echeance)}) : ${nettoyer(c.intitule)}`);
  const subventions = [...(entrees.subventions ?? [])]
    .sort((a, b) => a.echeance.localeCompare(b.echeance))
    .map((x) => `compte rendu ${echeanceTexte(x.echeance)} : ${nettoyer(x.titre)}`);
  const frais = entrees.fraisEnAttente ?? 0;

  const sections: Section[] = [
    { titre: "Événements", lignes: evenements },
    { titre: "Tâches à faire", lignes: taches },
    { titre: "Échéances", lignes: echeances },
    { titre: "Contrats et assurances", lignes: contrats },
    { titre: "Subventions", lignes: subventions },
    { titre: "Trésorerie", lignes: frais > 0 ? [`${frais} note${frais > 1 ? "s" : ""} de frais à valider`] : [] },
    { titre: "Fins de mandat", lignes: lignesFinsMandat(entrees.mandats ?? [], aujourdhui).map(nettoyer) },
  ].filter((s) => s.lignes.length > 0);

  const asso = nettoyer(entrees.asso);
  const objet = `Récap de la semaine : ${asso}`;
  if (sections.length === 0) return { vide: true, objet, discord: "", texte: "" };

  const corps = (puce: string, gras: (t: string) => string) =>
    sections.map((s) => [gras(s.titre), ...limiter(s.lignes).map((l) => `${puce} ${l}`)].join("\n")).join("\n\n");

  const discord = `📅 **Récap de la semaine : ${asso}**\n\n${corps("•", (t) => `**${t}**`)}`.slice(0, MAX_DISCORD);
  const texte = `Récap de la semaine pour ${asso}\n\n${corps("-", (t) => t)}\n\nÀ cette semaine !`;
  return { vide: false, objet, discord, texte };
}
