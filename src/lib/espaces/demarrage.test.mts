import assert from "node:assert/strict";
import { test } from "node:test";
import { enSlug, slugLibre } from "./demarrage.ts";

test("enlève accents et ponctuation", () => {
  assert.equal(enSlug("  Été & Fête d'Évry ! "), "ete-fete-d-evry");
});

test("évite les slugs pris, vides ou réservés", () => {
  assert.equal(slugLibre("BDE", ["bde", "bde-2"], "asso"), "bde-3");
  assert.equal(slugLibre("!!!", [], "asso"), "asso");
  assert.equal(slugLibre("Nouveau", [], "espace"), "nouveau-2");
});
