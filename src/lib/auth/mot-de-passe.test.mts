import assert from "node:assert/strict";
import { test } from "node:test";
import { verifierNouveau } from "./mot-de-passe.ts";

test("exige 8 caractères et deux saisies identiques", () => {
  assert.equal(verifierNouveau("court", "court"), "court");
  assert.equal(verifierNouveau("assez-long", "assez-lonk"), "different");
  assert.equal(verifierNouveau("assez-long", "assez-long"), null);
});
