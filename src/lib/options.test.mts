import assert from "node:assert/strict";
import { test } from "node:test";
import { attributs, DEFAUT, lireOptions } from "./options.ts";

test("lecture : défaut, valeurs inconnues et ancien choix sombre", () => {
  assert.deepEqual(lireOptions(null), DEFAUT);
  assert.deepEqual(lireOptions("pas du json"), DEFAUT);
  assert.equal(lireOptions(null, "sombre").theme, "sombre");
  assert.equal(lireOptions(JSON.stringify({ theme: "auto", texte: "enorme", sansAnimation: "oui" })).texte, "normal");
  assert.equal(lireOptions(JSON.stringify({ theme: "auto", texte: "grand", sansAnimation: true, contraste: true })).sansAnimation, true);
});

test("attributs : auto suit le système, valeurs par défaut absentes", () => {
  assert.equal(attributs({ ...DEFAUT, theme: "auto" }, true)["data-theme"], "sombre");
  assert.equal(attributs({ ...DEFAUT, theme: "auto" }, false)["data-theme"], null);
  assert.equal(attributs({ ...DEFAUT, theme: "clair" }, true)["data-theme"], null);
  const a = attributs({ ...DEFAUT, theme: "sombre", texte: "tres-grand", sansAnimation: true, contraste: true, interligne: true, policeLisible: true, liensSoulignes: true }, false);
  assert.deepEqual(a, { "data-theme": "sombre", "data-texte": "tres-grand", "data-anim": "reduit", "data-contraste": "fort", "data-interligne": "large", "data-police": "lisible", "data-liens": "soulignes" });
  assert.equal(lireOptions(JSON.stringify({ raccourcis: false })).raccourcis, false);
  assert.equal(lireOptions("{}").raccourcis, true);
});
