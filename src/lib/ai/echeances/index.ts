import { createAdminClient } from "@/lib/supabase/admin";
import { askClaude } from "../claude";
import type { LecteurRole } from "../search";

export type EcheanceProposee = { titre: string; echeance: string; documentId: string; documentTitre: string; extrait: string };

const SYSTEM = `Tu repères dans un document d'association étudiante les ÉCHÉANCES À VENIR : dates limites, rendez-vous administratifs, assemblées prévues,
renouvellements, dépôts de dossier. Une échéance = une action à faire pour une date précise.
Réponds UNIQUEMENT par un tableau JSON : [{"titre": string, "echeance": "AAAA-MM-JJ", "extrait": string}].
"extrait" : la phrase du document qui la mentionne. Utilise la date de référence fournie pour compléter l'année quand elle manque
(prochaine occurrence après cette date). Ignore les événements passés, les dates sans action, et ne devine jamais une date absente.`;

const cache = new Map<string, { faits: Omit<EcheanceProposee, "documentId" | "documentTitre">[] }>();

function parseTableau(brut: string): { titre?: unknown; echeance?: unknown; extrait?: unknown }[] {
  try {
    const json = JSON.parse(brut.slice(brut.indexOf("["), brut.lastIndexOf("]") + 1));
    return Array.isArray(json) ? json : [];
  } catch {
    return [];
  }
}

const normaliser = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Échéances à venir trouvées dans les documents lisibles par `role`, hors celles déjà suivies (obligations_asso). Rien n'est enregistré :
 * c'est au bureau de valider. Serveur uniquement (vérifier les droits avant).
 */
export async function extraireEcheances(assoId: string, role: LecteurRole): Promise<EcheanceProposee[]> {
  const supabase = createAdminClient();
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const [{ data: docs }, { data: dossiers }, { data: suivies }] = await Promise.all([
    supabase.from("documents").select("id, titre, contenu, dossier_id, date_doc").eq("asso_id", assoId).not("contenu", "is", null).order("date_doc", { ascending: false }).limit(12),
    supabase.from("dossiers").select("id, roles_lecture").eq("asso_id", assoId),
    supabase.from("obligations_asso").select("titre, echeance").eq("asso_id", assoId),
  ]);
  const lisibles = new Set((dossiers ?? []).filter((d) => role === "bureau" || (d.roles_lecture as string[]).includes(role)).map((d) => d.id));
  const visibles = (docs ?? []).filter((d) => role === "bureau" || !d.dossier_id || lisibles.has(d.dossier_id));

  const lots = await Promise.allSettled(
    visibles.map(async (d) => {
      const cle = `${d.id}/${d.contenu?.length}/${aujourdhui}`;
      let faits = cache.get(cle)?.faits;
      if (!faits) {
        const brut = await askClaude({
          system: SYSTEM,
          maxTokens: 700,
          messages: [{ role: "user", content: `Date de référence : ${aujourdhui}\nTitre : ${d.titre}\n\n${(d.contenu ?? "").slice(0, 5000)}` }],
        });
        faits = parseTableau(brut).flatMap((x) =>
          typeof x.titre === "string" && typeof x.echeance === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.echeance) && x.echeance >= aujourdhui
            ? [{ titre: x.titre.trim(), echeance: x.echeance, extrait: String(x.extrait ?? "").slice(0, 300) }]
            : [],
        );
        cache.set(cle, { faits });
      }
      return faits.map((f) => ({ ...f, documentId: d.id, documentTitre: d.titre }));
    }),
  );
  if (lots.length > 0 && lots.every((l) => l.status === "rejected")) throw (lots[0] as PromiseRejectedResult).reason;

  const connues = new Set((suivies ?? []).map((o) => `${normaliser(o.titre)}/${o.echeance}`));
  const vues = new Set<string>();
  return lots
    .flatMap((l) => (l.status === "fulfilled" ? l.value : []))
    .filter((e) => {
      const k = `${normaliser(e.titre)}/${e.echeance}`;
      if (connues.has(k) || vues.has(k)) return false;
      vues.add(k);
      return true;
    })
    .sort((a, b) => a.echeance.localeCompare(b.echeance));
}
