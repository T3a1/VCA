import assert from "node:assert/strict";
import { test } from "node:test";
import { ajouter, basculer, deplacer, ecrireTuiles, lireTuiles, reordonner } from "./tuiles.ts";

test("lecture tolérante : inconnu ignoré, absentes ajoutées, doublons retirés", () => {
  const e = lireTuiles("chiffres,x,chiffres|zzz,activite");
  assert.deepEqual(e.ordre, ["chiffres", "avenir", "activite", "taches", "reunions"]);
  assert.deepEqual(e.masquees.sort(), ["activite", "reunions", "taches"]);
  assert.deepEqual(lireTuiles(undefined), { ordre: ["avenir", "activite", "chiffres", "taches", "reunions"], masquees: ["taches", "reunions"] });
});

test("déplacer et masquer, avec aller-retour du cookie", () => {
  let e = lireTuiles(undefined);
  e = deplacer(e, "chiffres", -1);
  assert.deepEqual(e.ordre, ["avenir", "chiffres", "activite", "taches", "reunions"]);
  assert.equal(deplacer(e, "avenir", -1), e);
  e = basculer(e, "avenir");
  assert.deepEqual(lireTuiles(ecrireTuiles(e)), e);
  assert.deepEqual(basculer(e, "avenir").masquees, ["taches", "reunions"]);
});

test("réordonner par glisser-déposer et ajouter depuis la bibliothèque", () => {
  const e = lireTuiles(undefined);
  assert.deepEqual(reordonner(e, "chiffres", "avenir").ordre.slice(0, 3), ["chiffres", "avenir", "activite"]);
  assert.equal(reordonner(e, "avenir", "avenir"), e);
  const a = ajouter(e, "taches");
  assert.equal(a.ordre.at(-1), "taches");
  assert.ok(!a.masquees.includes("taches"));
});
