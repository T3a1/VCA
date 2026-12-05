// Évaluation de l'assistant sur le seed : `npm run eval:ia -- "libellé de l'essai"`. Nécessite .env.local (clés Supabase et Gemini).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { JEU, noter } from "../../src/lib/ai/eval/index.ts";
import { askMemory } from "../../src/lib/ai/memory.ts";
import { createAdminClient } from "../../src/lib/supabase/admin.ts";

const FICHIER = new URL("../../docs/eval-ia.json", import.meta.url);
const libelle = process.argv[2] ?? "essai";
const db = createAdminClient();
const { data: assos } = await db.from("assos").select("id, slug");
const idDe = (slug: string) => assos?.find((a) => a.slug === slug)?.id;

const echecs: { question: string; raisons: string[] }[] = [];
for (const cas of JEU) {
  const asso = idDe(cas.asso);
  if (!asso) { echecs.push({ question: cas.question, raisons: [`asso introuvable : ${cas.asso}`] }); continue; }
  try {
    const r = await askMemory(asso, cas.question, "bureau");
    const v = noter(cas, r.answer, r.sources.map((s) => s.title));
    console.log(v.ok ? "OK    " : "ECHEC ", cas.question, v.ok ? "" : `→ ${v.raisons.join(" ; ")}`);
    if (!v.ok) echecs.push({ question: cas.question, raisons: v.raisons });
  } catch (e) {
    echecs.push({ question: cas.question, raisons: [`erreur : ${String(e).slice(0, 120)}`] });
    console.log("ERREUR", cas.question, String(e).slice(0, 120));
  }
}

const historique = existsSync(FICHIER) ? (JSON.parse(readFileSync(FICHIER, "utf8")) as { score: number }[]) : [];
const score = Math.round(((JEU.length - echecs.length) / JEU.length) * 100);
const avant = historique.at(-1)?.score;
historique.push({ date: new Date().toISOString(), libelle, score, reussis: JEU.length - echecs.length, total: JEU.length, echecs } as never);
writeFileSync(FICHIER, `${JSON.stringify(historique, null, 2)}\n`);
console.log(`\nScore : ${score} % (${JEU.length - echecs.length}/${JEU.length})${avant === undefined ? "" : ` · avant : ${avant} % (${score - avant >= 0 ? "+" : ""}${score - avant})`}`);
