import assert from "node:assert/strict";
import { test } from "node:test";
import { echeance, obligationsPour } from "../../app/(app)/calendrier/obligations/referentiel.ts";

test("chaque type d'asso a ses obligations propres et communes", () => {
  const titres = (t: Parameters<typeof obligationsPour>[0]) => obligationsPour(t).map((o) => o.titre);
  assert.ok(titres("sportive").includes("Affiliation et licences"));
  assert.ok(!titres("sportive").includes("Dossier FSDIE"));
  assert.ok(titres("etudiante").includes("Dossier FSDIE"));
  for (const t of ["etudiante", "sportive", "quartier", "culturelle", "caritative"] as const)
    assert.ok(titres(t).includes("Assemblée générale annuelle"));
});

test("échéance en fin de mois sur l'année scolaire", () => {
  assert.equal(echeance(10, "2026-12-05"), "2026-10-31");
  assert.equal(echeance(6, "2026-12-05"), "2027-06-30");
  assert.equal(echeance(2, "2027-09-01"), "2028-02-29");
});
