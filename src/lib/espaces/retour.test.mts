import assert from "node:assert/strict";
import { test } from "node:test";
import { pageApresChangement } from "./retour.ts";

const apres = (chemin: string) => pageApresChangement(`https://exemple.test${chemin}`);

test("reste sur la page du module, sans les paramètres", () => {
  assert.equal(apres("/cloud?asso=abc"), "/cloud");
  assert.equal(apres("/calendrier/obligations"), "/calendrier/obligations");
});

test("remonte à la liste depuis une fiche ou un événement", () => {
  assert.equal(apres("/wiki/123"), "/wiki");
  assert.equal(apres("/evenements/123/modifier"), "/evenements");
});

test("laisse l'appelant ouvrir la page de l'asso depuis /espaces", () => {
  assert.equal(apres("/espaces/campus/bde"), null);
});

test("retombe sur l'accueil sans Referer exploitable", () => {
  assert.equal(pageApresChangement(null), "/accueil");
  assert.equal(apres("//autre-site.test/x"), "/accueil");
});
