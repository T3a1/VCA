import assert from "node:assert/strict";
import { test } from "node:test";
import { proces, quorum, type Assemblee } from "../app/(app)/ag/textes.ts";

const a: Assemblee = { id: "1", tenue_le: "2027-06-01", lieu: "B12", ordre_du_jour: "Bilan", inscrits: 41, quorum_pct: 25, presents: 10, decisions: null, faits: [] };

test("quorum arrondi au supérieur et signalé dans le PV", () => {
  assert.equal(quorum(a), 11);
  assert.match(proces("X", a), /NON atteint/);
  assert.match(proces("X", { ...a, presents: 11 }), /11 sur 41 \(quorum : 11, atteint\)/);
});
