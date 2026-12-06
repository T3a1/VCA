import assert from "node:assert/strict";
import { test } from "node:test";
import { anneesDisponibles, deLAnnee, parMois, repartition } from "./tresorerie.ts";

test("parMois : septembre en tête, août en dernier, centimes exacts", () => {
  const m = parMois([
    { date_depense: "2026-09-03", montant: 0.1 },
    { date_depense: "2026-09-20", montant: "0.2" },
    { date_depense: "2027-08-31", montant: 5 },
    { date_depense: "2027-01-10", montant: 12.5 },
  ]);
  assert.equal(m[0].mois, "sept.");
  assert.equal(m[0].total, 0.3);
  assert.equal(m[4].total, 12.5);
  assert.equal(m[11].total, 5);
});

test("deLAnnee et anneesDisponibles", () => {
  const l = [{ date_depense: "2026-10-01" }, { date_depense: "2027-03-01" }, { date_depense: "2026-05-01" }];
  assert.equal(deLAnnee(l, 2026).length, 2);
  assert.deepEqual(anneesDisponibles(["2025-10-01"], "2026-12-06"), [2026, 2025]);
});

test("repartition : tri et pourcentages", () => {
  const r = repartition([{ titre: "a", total: 25 }, { titre: "b", total: 75 }, { titre: "c", total: 0 }]);
  assert.deepEqual(r.map((x) => [x.titre, x.pct]), [["b", 75], ["a", 25]]);
});
