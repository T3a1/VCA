import assert from "node:assert/strict";
import { test } from "node:test";
import { PAR_POSTE, suggestions } from "./suggestions.ts";

const base = { role: "bureau" as const, obligationsEnRetard: [], postesAnciens: [], dernierEvenement: null, evenementAVenir: false };

test("le poste donne ses questions en premier", () => {
  const t = suggestions({ ...base, poste: "tresorier" });
  assert.deepEqual(t.slice(0, 2), PAR_POSTE.tresorier.slice(0, 2));
  assert.ok(t.length >= 4 && t.length <= 6);
});

test("poste inconnu ou absent : comportement d'avant", () => {
  assert.deepEqual(suggestions({ ...base, poste: "inconnu" }), suggestions(base));
  assert.equal(new Set(suggestions({ ...base, poste: "president" })).size, suggestions({ ...base, poste: "president" }).length);
});
