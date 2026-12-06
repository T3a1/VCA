import assert from "node:assert/strict";
import { test } from "node:test";
import { chiffresCles, phrasePitch, type StatsEspace } from "./stats.ts";

const base: StatsEspace = { assos: 3, membres: 42, documents: 120, documents30: 15, questions: 80, questions30: 0, evenements: 12, inscriptions: 300, taches: 50, tachesFaites: 25, reunions: 0 };

test("chiffres clés : valeurs nulles masquées, détails calculés", () => {
  const c = chiffresCles(base);
  assert.equal(c.some((l) => l.libelle.startsWith("réunions")), false);
  assert.equal(c.find((l) => l.libelle.startsWith("documents"))?.detail, "+15 ces 30 jours");
  assert.equal(c.find((l) => l.libelle.startsWith("questions"))?.detail, undefined);
  assert.equal(c.find((l) => l.libelle.startsWith("tâches"))?.detail?.startsWith("50 %"), true);
});

test("phrase de pitch : accords et chiffres présents seulement", () => {
  assert.equal(phrasePitch(base), "AssoHUB, c'est déjà 3 associations, 42 membres, 120 documents sauvegardés, 80 questions posées à l'assistant, 12 événements.");
  assert.equal(phrasePitch({ ...base, assos: 1, membres: 1, documents: 0, questions: 0, evenements: 0 }), "AssoHUB, c'est déjà 1 association, 1 membre.");
});
