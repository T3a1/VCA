// Frise de la mémoire : logique pure (aucun accès base), testée par frise.test.mts.

export type TypeFrise = "mandat" | "ag" | "evenement" | "decision" | "document" | "journal";

export type ElementFrise = {
  id: string;
  type: TypeFrise;
  /** Jour AAAA-MM-JJ. */
  date: string;
  titre: string;
  detail?: string;
  /** Page de l'élément source. */
  href: string;
};

export type GroupeAnnee = { annee: string; elements: ElementFrise[] };

export const TYPES_FRISE: TypeFrise[] = ["mandat", "ag", "evenement", "decision", "document", "journal"];

const JOUR = /^\d{4}-\d{2}-\d{2}/;

/** Année scolaire d'un jour AAAA-MM-JJ : de septembre à août (« 2025-2026 »). null si la date est illisible. */
export function anneeScolaire(date: string): string | null {
  if (!JOUR.test(date)) return null;
  const an = Number(date.slice(0, 4));
  const mois = Number(date.slice(5, 7));
  if (mois < 1 || mois > 12) return null;
  const debut = mois >= 9 ? an : an - 1;
  return `${debut}-${debut + 1}`;
}

/** Jour AAAA-MM-JJ (heure de Paris) d'un horodatage ISO ; date seule inchangée ; "" si illisible. */
export function jourParis(valeur: string | null | undefined): string {
  if (!valeur) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return valeur;
  const d = new Date(valeur);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
}

const coupe = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

export function elementsMandats(lignes: { id: string; poste: string; personne: string; debut: string; fin: string | null }[]): ElementFrise[] {
  const out: ElementFrise[] = [];
  for (const m of lignes) {
    out.push({ id: `${m.id}-debut`, type: "mandat", date: m.debut, titre: `${m.personne} prend le poste de ${m.poste}`, href: "/mandats" });
    if (m.fin) out.push({ id: `${m.id}-fin`, type: "mandat", date: m.fin, titre: `Fin du mandat de ${m.personne} (${m.poste})`, href: "/mandats" });
  }
  return out;
}

export function elementsAg(lignes: { id: string; tenue_le: string; lieu: string; decisions: string | null }[]): ElementFrise[] {
  return lignes.map((a) => ({
    id: a.id,
    type: "ag",
    date: a.tenue_le,
    titre: "Assemblée générale",
    detail: a.decisions?.trim() ? coupe(a.decisions.trim(), 160) : `Lieu : ${a.lieu}`,
    href: "/ag",
  }));
}

export function elementsEvenements(lignes: { id: string; titre: string; debut: string; lieu: string | null }[]): ElementFrise[] {
  return lignes.map((e) => ({ id: e.id, type: "evenement", date: jourParis(e.debut), titre: e.titre, detail: e.lieu ?? undefined, href: `/evenements/${e.id}` }));
}

/** Documents du cloud, datés par leur date propre (date_doc) sinon par leur dépôt. */
export function elementsDocuments(lignes: { id: string; titre: string; date_doc: string | null; created_at: string }[]): ElementFrise[] {
  return lignes.map((d) => ({ id: d.id, type: "document", date: d.date_doc && JOUR.test(d.date_doc) ? d.date_doc.slice(0, 10) : jourParis(d.created_at), titre: d.titre, href: `/cloud?doc=${d.id}` }));
}

export function elementsDecisions(lignes: { id: string; titre: string; contenu: string; created_at: string }[]): ElementFrise[] {
  return lignes.map((f) => ({
    id: f.id,
    type: "decision",
    date: jourParis(f.created_at),
    titre: f.titre,
    detail: f.contenu.trim() ? coupe(f.contenu.replace(/[#*_>`]/g, "").replace(/\s+/g, " ").trim(), 160) : undefined,
    href: `/wiki/${f.id}`,
  }));
}

const ACTIONS_JOURNAL: Record<string, string> = { depot: "Dépôt", suppression: "Suppression", transfert: "Transfert d'accès" };

export function elementsJournal(lignes: { id: string; action: string; objet: string; created_at: string }[]): ElementFrise[] {
  return lignes.map((j) => ({ id: j.id, type: "journal", date: jourParis(j.created_at), titre: `${ACTIONS_JOURNAL[j.action] ?? j.action} : ${j.objet}`, href: "/journal" }));
}

/**
 * Groupe les éléments par année scolaire, la plus récente d'abord, chaque groupe du plus récent au plus ancien.
 * Les éléments sans date lisible sont écartés. `annee` filtre sur une année scolaire.
 */
export function construireFrise(elements: ElementFrise[], annee?: string | null, types?: TypeFrise[] | null): GroupeAnnee[] {
  const parAnnee = new Map<string, ElementFrise[]>();
  for (const e of elements) {
    const a = anneeScolaire(e.date);
    if (!a || (annee && a !== annee) || (types && !types.includes(e.type))) continue;
    parAnnee.set(a, [...(parAnnee.get(a) ?? []), e]);
  }
  return [...parAnnee.entries()]
    .sort(([x], [y]) => y.localeCompare(x))
    .map(([a, els]) => ({ annee: a, elements: els.sort((x, y) => y.date.localeCompare(x.date) || x.id.localeCompare(y.id)) }));
}

/** Années scolaires présentes, la plus récente d'abord (pour le filtre). */
export function anneesDisponibles(elements: ElementFrise[]): string[] {
  return construireFrise(elements).map((g) => g.annee);
}
