// Masquage des données sensibles : node --test src/lib/cloud/masking.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { masquer, rapportMasques } from "./masking.ts";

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

test("masque les passages ajoutés à la relecture et fait le rapport", () => {
  const { texte, rapport } = masquer("Hugo (hugo@example.org) loge 3 rue X. HUGO confirme. a.b", ["hugo", "3 rue X", "a.b", "masqué", "x"]);
  assert.equal(texte, "[PASSAGE MASQUÉ] ([EMAIL MASQUÉ]) loge [PASSAGE MASQUÉ]. [PASSAGE MASQUÉ] confirme. [PASSAGE MASQUÉ]");
  assert.deepEqual(rapport, { email: 1, manuel: 4 });
  assert.deepEqual(rapportMasques(texte), [
    { libelle: "Emails", nombre: 1 },
    { libelle: "Masqués à la main", nombre: 4 },
  ]);
});
