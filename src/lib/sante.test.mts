import assert from "node:assert/strict";
import { test } from "node:test";
import { score } from "../app/(app)/sante/score.ts";

const vide = { passations: 0, etapes: 0, etapesFaites: 0, fiches: 0, accesTotal: 0, accesTransferes: 0, retards: 0, documents: 0, wiki: 0 };

test("score de 15 sans rien, 100 quand tout est fait", () => {
  assert.equal(score(vide).total, 15);
  const complet = score({ passations: 1, etapes: 4, etapesFaites: 4, fiches: 1, accesTotal: 2, accesTransferes: 2, retards: 0, documents: 8, wiki: 3 });
  assert.equal(complet.total, 100);
  assert.deepEqual(complet.points, []);
});
