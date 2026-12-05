import { askClaude } from "@/lib/ai";
import { createClient } from "@/lib/supabase/server";

export type Fait = { libelle: string; date?: string };
export type Donnees = {
  asso: string;
  echeances: Fait[];
  evenements: Fait[];
  acces: Fait[];
  passations: Fait[];
};

const fr = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

/** Faits du brief, lus avec les droits du membre connecté (RLS). */
export async function collecterDonnees(assoId: string, nomAsso: string): Promise<Donnees> {
  const supabase = await createClient();
  const aujourdhui = new Date().toISOString();
  const [ob, ev, ac, pa] = await Promise.all([
    supabase.from("obligations_asso").select("titre, echeance").eq("asso_id", assoId).eq("fait", false).order("echeance").limit(8),
    supabase.from("evenements").select("titre, debut, lieu").eq("asso_id", assoId).gte("debut", aujourdhui).order("debut").limit(6),
    supabase.from("acces").select("service, poste").eq("asso_id", assoId).is("transfere_a", null).limit(10),
    supabase.from("passations").select("poste, statut, checklist").eq("asso_id", assoId).eq("statut", "en_cours"),
  ]);
  return {
    asso: nomAsso,
    echeances: (ob.data ?? []).map((o) => ({ libelle: o.titre, date: o.echeance })),
    evenements: (ev.data ?? []).map((e) => ({ libelle: `${e.titre}${e.lieu ? ` (${e.lieu})` : ""}`, date: e.debut })),
    acces: (ac.data ?? []).map((a) => ({ libelle: `${a.service}${a.poste ? ` — ${a.poste}` : ""}` })),
    passations: (pa.data ?? []).map((p) => {
      const liste = (p.checklist ?? []) as { fait: boolean }[];
      return { libelle: `${p.poste} : ${liste.filter((i) => i.fait).length}/${liste.length} étapes faites` };
    }),
  };
}

const SYSTEM = `Tu écris le brief d'accueil du nouveau bureau d'une association étudiante, à partir des faits fournis (et seulement eux).
Format markdown court, en français, exactement 3 sections :
## Priorités (3 puces, la plus urgente d'abord)
## Risques (2 à 3 puces : ce qui peut mal tourner si on n'agit pas)
## Échéances (puces datées, ordre chronologique)
Phrases brèves et concrètes. N'invente aucune date, aucun chiffre. Si une section n'a pas de matière, écris « Rien de critique pour l'instant ».`;

const cache = new Map<string, { jusqua: number; texte: string }>();

/** Synthèse IA des priorités, risques et échéances (cache 10 min par asso). */
export async function synthese(assoId: string, d: Donnees): Promise<string> {
  const enCache = cache.get(assoId);
  if (enCache && enCache.jusqua > Date.now()) return enCache.texte;
  const lignes = (titre: string, faits: Fait[]) =>
    `${titre} :\n${faits.length ? faits.map((f) => `- ${f.libelle}${f.date ? ` (${fr(f.date)})` : ""}`).join("\n") : "- (aucun)"}`;
  const texte = (
    await askClaude({
      system: SYSTEM,
      maxTokens: 700,
      messages: [
        {
          role: "user",
          content: `Aujourd'hui : ${fr(new Date().toISOString())}. Asso : ${d.asso}.\n\n${lignes("Obligations à venir", d.echeances)}\n\n${lignes("Événements à venir", d.evenements)}\n\n${lignes("Accès pas encore transmis", d.acces)}\n\n${lignes("Passations en cours", d.passations)}`,
        },
      ],
    })
  ).trim();
  cache.set(assoId, { jusqua: Date.now() + 10 * 60_000, texte });
  return texte;
}
