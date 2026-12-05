import { createAdminClient } from "@/lib/supabase/admin";
import { askClaude } from "../claude";
import type { LecteurRole } from "../search";

export type Contradiction = {
  sujet: string;
  versions: { documentId: string; titre: string; valeur: string }[];
  explication: string;
};

type Fait = { sujet: string; valeur: string };

const SYSTEM_FAITS = `Tu extrais d'un document d'association les faits vérifiables : montants, totaux, nombres (couverts, places, présents), dates, durées, noms de personnes ou de structures.
Réponds UNIQUEMENT par un tableau JSON : [{"sujet": string, "valeur": string}]. Le sujet doit être précis et comparable d'un document à l'autre
(inclure l'événement ET l'année, ex. « Gala 2025 : total TTC du traiteur »). Ignore les données masquées (« [IBAN masqué] »...). Maximum 15 faits, sans interprétation.`;

const SYSTEM_COMPARE = `Tu cherches les CONTRADICTIONS entre des faits extraits de documents différents d'une même association.
Il y a contradiction quand deux documents donnent des valeurs incompatibles pour le MÊME sujet (même événement, même année, même grandeur).
Ce n'est PAS une contradiction : des années différentes, des grandeurs différentes (devis vs réalisé, prévu vs présents), ou une évolution normale.
Réponds UNIQUEMENT par un tableau JSON, vide s'il n'y en a pas : [{"sujet": string, "documents": [{"id": string, "valeur": string}], "explication": string}].`;

const cacheFaits = new Map<string, Fait[]>();

function parseTableau<T>(brut: string): T[] {
  try {
    const json = JSON.parse(brut.slice(brut.indexOf("["), brut.lastIndexOf("]") + 1));
    return Array.isArray(json) ? json : [];
  } catch {
    return [];
  }
}

async function faitsDuDocument(id: string, titre: string, contenu: string): Promise<Fait[]> {
  const cle = `${id}/${contenu.length}`;
  const connu = cacheFaits.get(cle);
  if (connu) return connu;
  const brut = await askClaude({
    system: SYSTEM_FAITS,
    maxTokens: 900,
    messages: [{ role: "user", content: `Titre : ${titre}\n\n${contenu.slice(0, 5000)}` }],
  });
  const faits = parseTableau<Partial<Fait>>(brut)
    .filter((f) => typeof f.sujet === "string" && typeof f.valeur === "string")
    .map((f) => ({ sujet: f.sujet!, valeur: f.valeur! }));
  cacheFaits.set(cle, faits);
  return faits;
}

/** Contradictions (montants, dates, noms) entre les documents lisibles par `role`. Serveur uniquement (vérifier les droits avant). */
export async function detecterContradictions(assoId: string, role: LecteurRole): Promise<Contradiction[]> {
  const supabase = createAdminClient();
  const [{ data: docs }, { data: dossiers }] = await Promise.all([
    supabase.from("documents").select("id, titre, contenu, dossier_id").eq("asso_id", assoId).not("contenu", "is", null).limit(30),
    supabase.from("dossiers").select("id, roles_lecture").eq("asso_id", assoId),
  ]);
  const lisibles = new Set((dossiers ?? []).filter((d) => role === "bureau" || (d.roles_lecture as string[]).includes(role)).map((d) => d.id));
  const visibles = (docs ?? []).filter((d) => role === "bureau" || !d.dossier_id || lisibles.has(d.dossier_id));
  if (visibles.length < 2) return [];

  const lots = await Promise.allSettled(visibles.map((d) => faitsDuDocument(d.id, d.titre, d.contenu ?? "")));
  const lignes = visibles.flatMap((d, i) => {
    const l = lots[i];
    return l.status === "fulfilled" ? l.value.map((f) => `[${d.id}] (${d.titre}) ${f.sujet} = ${f.valeur}`) : [];
  });
  if (lignes.length === 0 && lots.every((l) => l.status === "rejected")) throw (lots[0] as PromiseRejectedResult).reason;

  const brut = await askClaude({ system: SYSTEM_COMPARE, maxTokens: 1500, messages: [{ role: "user", content: lignes.join("\n") }] });
  const titres = new Map(visibles.map((d) => [d.id, d.titre]));
  return parseTableau<{ sujet?: string; documents?: { id?: string; valeur?: string }[]; explication?: string }>(brut).flatMap((c) => {
    const versions = (c.documents ?? []).flatMap((v) =>
      v.id && titres.has(v.id) ? [{ documentId: v.id, titre: titres.get(v.id)!, valeur: String(v.valeur ?? "") }] : [],
    );
    return c.sujet && versions.length >= 2 ? [{ sujet: c.sujet, versions, explication: String(c.explication ?? "") }] : [];
  });
}
