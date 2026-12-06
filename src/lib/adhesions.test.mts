import assert from "node:assert/strict";
import { test } from "node:test";
import { lireCsv } from "../app/(app)/adhesions/csv.ts";

test("import CSV : en-tête, doublons, montants à virgule et lignes invalides", () => {
  const { lignes, ignorees } = lireCsv("nom;email;cotisation;payee\nA;a@x.org;12,50;oui\nA bis;A@x.org;20;non\nB;pas-un-mail;5;oui\n");
  assert.deepEqual(lignes, [{ nom: "A bis", email: "a@x.org", cotisation: 20, payee: false }]);
  assert.equal(ignorees, 1);
});
