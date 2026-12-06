import assert from "node:assert/strict";
import { test } from "node:test";
import { langueValide, traduire } from "./index.ts";

test("traduction : anglais traduit, français et inconnu inchangés", () => {
  assert.equal(traduire("Tâches", "en"), "Tasks");
  assert.equal(traduire("Tâches", "fr"), "Tasks".length ? "Tâches" : "");
  assert.equal(traduire("Texte jamais vu", "en"), "Texte jamais vu");
});

test("langue : seule « en » est reconnue", () => {
  assert.equal(langueValide("en"), "en");
  assert.equal(langueValide("de"), "fr");
  assert.equal(langueValide(undefined), "fr");
});
