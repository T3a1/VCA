import assert from "node:assert/strict";
import { test } from "node:test";
import { ecartAvec, nettoyerDetail, totalDetail } from "./caisse.ts";

test("nettoyerDetail ignore valeurs inconnues et quantités invalides", () => {
  assert.deepEqual(nettoyerDetail({ "500": "2", "123": 4, "100": -1, "1": 1.5, "2000": "3" }), { "500": 2, "2000": 3 });
});

test("totalDetail en centimes entiers", () => {
  assert.equal(totalDetail({ "2000": 2, "10": 3, "1": 1 }), 40.31);
  assert.equal(totalDetail({}), 0);
});

test("ecartAvec", () => {
  assert.equal(ecartAvec(100.1, null), null);
  assert.equal(ecartAvec(100.3, 100.1), 0.2);
  assert.equal(ecartAvec(90, 100), -10);
});
