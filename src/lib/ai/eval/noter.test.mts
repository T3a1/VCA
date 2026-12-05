import assert from "node:assert/strict";
import { test } from "node:test";
import { noter } from "./noter.ts";

test("réponse correcte avec variante et source", () => {
  const v = noter({ asso: "bde", type: "reponse", question: "?", attendu: [["2 000", "2000"]], source: "2026-09_CR" }, "Une subvention de 2 000 € [1]", ["2026-09_CR_AG.md"]);
  assert.equal(v.ok, true);
});

test("valeur fausse, mot interdit et source absente sont signalés", () => {
  const v = noter({ asso: "bde", type: "reponse", question: "?", attendu: ["800"], interdit: ["5 000"], source: "devis" }, "5 000 € de caution", []);
  assert.equal(v.ok, false);
  assert.equal(v.raisons.length, 3);
});

test("refus attendu : une affirmation est rejetée, un « je ne sais pas » accepté", () => {
  const cas = { asso: "bde", type: "refus", question: "?", interdit: ["Canberra"] } as const;
  assert.equal(noter(cas, "La capitale est Canberra.", []).ok, false);
  assert.equal(noter(cas, "Les extraits fournis ne contiennent aucune information à ce sujet.", []).ok, true);
});

test("le refus accentué du modèle est reconnu", () => {
  const cas = { asso: "bde", type: "refus", question: "?" } as const;
  assert.equal(noter(cas, "Je ne peux répondre qu'aux questions sur les documents de l'asso.", []).ok, true);
});
