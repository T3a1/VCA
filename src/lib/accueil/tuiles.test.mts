import assert from "node:assert/strict";
import { test } from "node:test";
import { basculer, deplacer, ecrireTuiles, lireTuiles } from "./tuiles.ts";

test("lecture tolérante : inconnu ignoré, absentes ajoutées, doublons retirés", () => {
  const e = lireTuiles("chiffres,x,chiffres|zzz,activite");
  assert.deepEqual(e.ordre, ["chiffres", "avenir", "activite"]);
  assert.deepEqual(e.masquees, ["activite"]);
  assert.deepEqual(lireTuiles(undefined), { ordre: ["avenir", "activite", "chiffres"], masquees: [] });
});

test("déplacer et masquer, avec aller-retour du cookie", () => {
  let e = lireTuiles(undefined);
  e = deplacer(e, "chiffres", -1);
  assert.deepEqual(e.ordre, ["avenir", "chiffres", "activite"]);
  assert.equal(deplacer(e, "avenir", -1), e);
  e = basculer(e, "avenir");
  assert.deepEqual(lireTuiles(ecrireTuiles(e)), e);
  assert.deepEqual(basculer(e, "avenir").masquees, []);
});
