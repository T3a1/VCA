import assert from "node:assert/strict";
import { test } from "node:test";
import { correspond, developper, mentionEnCours } from "./mentions.ts";

test("mention en cours : début de mot seulement", () => {
  assert.deepEqual(mentionEnCours("budget de #gal"), { car: "#", filtre: "gal", debut: 10 });
  assert.equal(mentionEnCours("écris à moi@example.org")?.car, undefined);
  assert.equal(mentionEnCours("pas de mention"), null);
  assert.deepEqual(mentionEnCours("@"), { car: "@", filtre: "", debut: 0 });
});

test("filtre sans accent ni casse", () => {
  assert.ok(correspond("Soirée d'hiver", "SOIREE"));
  assert.ok(!correspond("Gala 2027", "hiver"));
});

test("développe les titres connus, le plus long d'abord", () => {
  const evts = [
    { id: "1", titre: "Gala", debut: "2027-03-12T19:30:00+01:00", lieu: null },
    { id: "2", titre: "Gala 2027", debut: "2027-03-12T19:30:00+01:00", lieu: "L'Orangerie" },
  ];
  assert.match(developper("budget de #Gala 2027 ?", evts), /« Gala 2027 » \(12 mars, L'Orangerie\) \?/);
  assert.equal(developper("#Inconnu", evts), "#Inconnu");
});
