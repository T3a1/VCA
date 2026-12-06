import assert from "node:assert/strict";
import { test } from "node:test";
import { euros, lirePrix, recettes } from "./billetterie.ts";

const tarifs = [{ id: "a", nom: "Étudiant", prix: 5, places: 2 }, { id: "b", nom: "Extérieur", prix: 8.5, places: null }];

test("recettes par tarif, places restantes et inscrits sans tarif", () => {
  const r = recettes(tarifs, [{ tarif_id: "a" }, { tarif_id: "a" }, { tarif_id: "b" }, { tarif_id: null }, { tarif_id: "supprime" }]);
  assert.equal(r.lignes[0].recette, 10);
  assert.equal(r.lignes[0].restantes, 0);
  assert.equal(r.lignes[1].recette, 8.5);
  assert.equal(r.lignes[1].restantes, null);
  assert.equal(r.sansTarif, 2);
  assert.equal(r.total, 18.5);
});

test("prix : virgule acceptée, valeurs invalides refusées", () => {
  assert.equal(lirePrix("7,50"), 7.5);
  assert.equal(lirePrix("5 €"), 5);
  assert.equal(lirePrix("0"), 0);
  assert.equal(lirePrix("-3"), null);
  assert.equal(lirePrix("abc"), null);
  assert.equal(lirePrix("1.234"), null);
});

test("affichage en euros", () => {
  assert.equal(euros(5), "5 €");
  assert.match(euros(7.5), /^7,50\s€$/);
});
