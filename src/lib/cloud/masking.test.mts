// Masquage des données sensibles : node --test src/lib/cloud/masking.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { masquer } from "./masking.ts";

test("masque email, téléphone et IBAN et les compte", () => {
  const { texte, maskedCount } = masquer(
    "Contact : tresorerie@example.org, 06 12 34 56 78, IBAN FR76 3000 6000 0112 3456 7890 189",
  );
  assert.doesNotMatch(texte, /example\.org|06 12|FR76/);
  assert.equal(maskedCount, 3);
});

test("laisse intact un texte sans donnée sensible", () => {
  const phrase = "Le gala aura lieu le 22/01/2027 au gymnase, budget 1 200 euros.";
  assert.deepEqual([masquer(phrase).texte, masquer(phrase).maskedCount], [phrase, 0]);
});
