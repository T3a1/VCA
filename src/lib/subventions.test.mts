import assert from "node:assert/strict";
import { test } from "node:test";
import { aFaire, anneeUniversitaire, tauxObtention } from "./subventions.ts";

test("année universitaire : septembre à août", () => {
  assert.equal(anneeUniversitaire("2026-09-01"), 2026);
  assert.equal(anneeUniversitaire("2027-08-31"), 2026);
  assert.equal(anneeUniversitaire("2026-01-15"), 2025);
});

test("à faire : retard seulement après l'échéance, retards en tête", () => {
  const l = (id: string, statut: "prete" | "envoyee" | "acceptee", e: string | null) => ({ id, titre: id, statut, date_envoi: null, echeance_compte_rendu: e });
  const t = aFaire([l("a", "prete", null), l("b", "acceptee", "2026-01-10"), l("c", "acceptee", "2026-12-31")], "2026-06-01");
  assert.equal(t[0].id, "b");
  assert.equal(t[0].retard, true);
  assert.equal(t.find((x) => x.id === "c")?.retard, false);
  assert.equal(t.length, 3);
});

test("taux d'obtention", () => {
  assert.equal(tauxObtention([{ statut: "brouillon", montant_accorde: null }]), null);
  assert.equal(
    tauxObtention([
      { statut: "acceptee", montant_accorde: 500 },
      { statut: "refusee", montant_accorde: null },
    ]),
    50,
  );
});
