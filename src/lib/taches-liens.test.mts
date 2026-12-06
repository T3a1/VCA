import assert from "node:assert/strict";
import { test } from "node:test";
import { candidats, doublonDe, similaire } from "./taches-liens.ts";

test("doublons : reformulation proche détectée, sujet différent non", () => {
  assert.equal(similaire("Réserver la salle", "Réserver une salle"), true);
  assert.equal(similaire("Relancer la mairie pour la salle", "Relancer la mairie"), true);
  assert.equal(similaire("Commander les affiches", "Réserver la salle"), false);
  assert.equal(similaire("Imprimer les flyers", "Imprimer les affiches"), false);
  assert.equal(doublonDe("Réserver salle", ["Faire le budget", "Réserver la salle"]), "Réserver la salle");
  assert.equal(doublonDe("Budget", []), null);
});

test("responsable : un seul, plusieurs (ambigu) ou aucun", () => {
  const m = [{ id: "1", nom: "Hugo Martin" }, { id: "2", nom: "Hugo Durand" }, { id: "3", nom: "Léa Roy" }];
  assert.deepEqual(candidats("Léa", m).map((x) => x.id), ["3"]);
  assert.deepEqual(candidats("hugo", m).map((x) => x.id), ["1", "2"]);
  assert.deepEqual(candidats("Hugo Durand", m).map((x) => x.id), ["2"]);
  assert.deepEqual(candidats("lea", m).map((x) => x.id), ["3"]);
  assert.deepEqual(candidats("Zoé", m), []);
  assert.deepEqual(candidats(" ", m), []);
});
