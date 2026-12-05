import { askClaude } from "../claude";
import { searchChunks, type LecteurRole } from "../search";

export type Manque = { sujet: string; couvert: boolean; suggestion: string | null };
export type ManquesPoste = { poste: string; label: string; manques: Manque[] };

/** Sujets qu'un successeur doit pouvoir retrouver dans la mémoire de l'asso, par poste. */
const SUJETS: Record<string, { label: string; sujets: string[] }> = {
  president: {
    label: "Président",
    sujets: ["statuts et règlement intérieur", "bilan moral et projets du mandat", "relations avec l'administration et les partenaires institutionnels", "composition du bureau et rôles", "calendrier annuel des événements"],
  },
  tresorier: {
    label: "Trésorier",
    sujets: ["accès et signataires du compte bancaire", "budget annuel et résultat financier", "procédure de remboursement et justificatifs", "subventions demandées et échéances", "factures et devis fournisseurs"],
  },
  secretaire: {
    label: "Secrétaire",
    sujets: ["comptes rendus d'assemblée générale", "liste des membres et adhésions", "déclaration en préfecture et obligations légales", "assurance de l'association", "organisation de la prochaine assemblée générale"],
  },
  respo_event: {
    label: "Respo événements",
    sujets: ["procédure d'organisation d'un événement", "traiteur et fournisseurs avec tarifs", "réservation des salles et autorisations", "bilan des derniers événements", "contacts partenaires et sponsors"],
  },
};

const SYSTEM = `Tu audites la mémoire d'une association étudiante pour sa passation. On te donne des sujets à couvrir et des extraits de ses documents.
Pour CHAQUE sujet, indique s'il est réellement couvert par les extraits (information précise et exploitable, pas une simple mention).
Réponds UNIQUEMENT par un tableau JSON, dans l'ordre des sujets : [{"sujet": string, "couvert": boolean, "suggestion": string}].
"suggestion" : si le sujet n'est pas couvert, une phrase d'action courte en français (« Ajouter le contrat d'assurance et le nom du référent »), sinon "".`;

const cache = new Map<string, { jusqua: number; valeur: ManquesPoste[] }>();

async function auditerPoste(assoId: string, role: LecteurRole, poste: string): Promise<ManquesPoste> {
  const { label, sujets } = SUJETS[poste];
  const trouves = await Promise.all(sujets.map((s) => searchChunks(assoId, s, role, 3)));
  const vus = new Map<string, string>();
  for (const chunks of trouves) for (const c of chunks) vus.set(c.id, `(${c.titre}) ${c.contenu.slice(0, 600)}`);
  const extraits = [...vus.values()].map((t, i) => `[${i + 1}] ${t}`).join("\n\n");

  let verdicts: Manque[] = sujets.map((sujet) => ({ sujet, couvert: false, suggestion: "Aucun document trouvé sur ce sujet." }));
  if (vus.size > 0) {
    const brut = await askClaude({
      system: SYSTEM,
      maxTokens: 800,
      messages: [{ role: "user", content: `Sujets :\n${sujets.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\nExtraits :\n\n${extraits}` }],
    });
    try {
      const json = JSON.parse(brut.slice(brut.indexOf("["), brut.lastIndexOf("]") + 1)) as Partial<Manque>[];
      verdicts = sujets.map((sujet, i) => {
        const v = json[i];
        const couvert = v?.couvert === true;
        return { sujet, couvert, suggestion: couvert ? null : v?.suggestion?.trim() || "Ajouter un document sur ce sujet." };
      });
    } catch {
      // réponse illisible : on garde le verdict prudent (tout à compléter)
    }
  }
  return { poste, label, manques: verdicts };
}

/** Sujets de passation sans document, par poste, avec une suggestion à compléter. Serveur uniquement (vérifier les droits avant). */
export async function detecterManques(assoId: string, role: LecteurRole): Promise<ManquesPoste[]> {
  const cle = `${assoId}/${role}`;
  const enCache = cache.get(cle);
  if (enCache && enCache.jusqua > Date.now()) return enCache.valeur;
  const valeur = await Promise.all(Object.keys(SUJETS).map((p) => auditerPoste(assoId, role, p)));
  cache.set(cle, { jusqua: Date.now() + 5 * 60_000, valeur });
  return valeur;
}
