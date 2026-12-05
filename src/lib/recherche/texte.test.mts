import assert from "node:assert/strict";
import { test } from "node:test";
import { contient, extrait, nettoyer } from "./texte.ts";

test("neutralise les caractères de filtre", () => {
  assert.equal(nettoyer('  gala,titre.eq("x")%  '), "gala titre.eq x");
});

test("ignore accents et majuscules", () => {
  assert.equal(contient("Inès Martin", "ines"), true);
});

test("extrait le passage autour du mot", () => {
  assert.equal(extrait("aaaa traiteur bbbb", "traiteur", 2), "…a traiteur b…");
});
