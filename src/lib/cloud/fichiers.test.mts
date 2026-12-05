// Contrôle des fichiers avant dépôt : node --test src/lib/cloud/fichiers.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { TAILLE_MAX, verifierFichier } from "./fichiers.ts";

test("accepte les formats gérés, quelle que soit la casse", () => {
  for (const nom of ["cr.md", "Bilan.PDF", "export.json"]) assert.equal(verifierFichier(nom, 10), null, nom);
});

test("refuse les fichiers vides, trop lourds ou d'un autre format", () => {
  assert.equal(verifierFichier("a.md", 0), "fichier");
  assert.equal(verifierFichier("a.pdf", TAILLE_MAX + 1), "taille");
  for (const nom of ["photo.png", "sans-extension", "pdf", "a.constructor"]) {
    assert.equal(verifierFichier(nom, 10), "format", nom);
  }
});
