// Limite de fréquence : node --test src/lib/debit.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { attente, categorie } from "./debit.ts";

test("classe les requêtes à limiter", () => {
  assert.equal(categorie("POST", "/connexion")?.nom, "connexion");
  assert.equal(categorie("POST", "/assistant")?.nom, "ia");
  assert.equal(categorie("GET", "/brief")?.nom, "ia");
  assert.equal(categorie("POST", "/cloud")?.nom, "envoi");
  assert.equal(categorie("GET", "/cloud"), null);
  assert.equal(categorie("GET", "/wiki"), null);
});

test("bloque au-delà du maximum puis rouvre après une minute", () => {
  for (let i = 0; i < 3; i++) assert.equal(attente("a", 3, 1000), 0);
  assert.equal(attente("a", 3, 11_000), 50);
  assert.equal(attente("b", 3, 11_000), 0);
  assert.equal(attente("a", 3, 61_000), 0);
});
