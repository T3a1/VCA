// Frise de la mémoire : node --test src/lib/frise.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { elementsDocuments, anneeScolaire, anneesDisponibles, construireFrise, elementsAg, elementsEvenements, elementsMandats, jourParis, type ElementFrise } from "./frise.ts";

const el = (id: string, date: string): ElementFrise => ({ id, type: "evenement", date, titre: id, href: "/" });

test("année scolaire : septembre ouvre l'année, août la ferme", () => {
  assert.equal(anneeScolaire("2025-09-01"), "2025-2026");
  assert.equal(anneeScolaire("2026-08-31"), "2025-2026");
  assert.equal(anneeScolaire("2026-01-15"), "2025-2026");
  assert.equal(anneeScolaire("pas une date"), null);
  assert.equal(anneeScolaire("2026-13-01"), null);
});

test("jourParis : date seule inchangée, horodatage converti à l'heure de Paris", () => {
  assert.equal(jourParis("2026-03-04"), "2026-03-04");
  assert.equal(jourParis("2026-03-04T23:30:00.000Z"), "2026-03-05");
  assert.equal(jourParis("n'importe quoi"), "");
  assert.equal(jourParis(null), "");
});

test("frise : années décroissantes, éléments du plus récent au plus ancien", () => {
  const g = construireFrise([el("a", "2024-10-01"), el("b", "2025-11-05"), el("c", "2025-09-10"), el("d", "2026-02-01")]);
  assert.deepEqual(g.map((x) => x.annee), ["2025-2026", "2024-2025"]);
  assert.deepEqual(g[0].elements.map((x) => x.id), ["d", "b", "c"]);
});

test("frise : filtre par année et rejet des dates illisibles", () => {
  const tous = [el("a", "2024-10-01"), el("b", "2025-11-05"), el("x", "")];
  assert.deepEqual(construireFrise(tous, "2024-2025").map((x) => x.annee), ["2024-2025"]);
  assert.deepEqual(construireFrise(tous, "1999-2000"), []);
  assert.deepEqual(anneesDisponibles(tous), ["2025-2026", "2024-2025"]);
});

test("mandats : un élément au début, un à la fin si le mandat est clos", () => {
  const e = elementsMandats([{ id: "m1", poste: "Trésorier", personne: "Léa", debut: "2024-09-15", fin: "2025-06-30" }, { id: "m2", poste: "Président", personne: "Sam", debut: "2025-09-01", fin: null }]);
  assert.equal(e.length, 3);
  assert.ok(e[0].titre.includes("Léa") && e[1].titre.startsWith("Fin du mandat"));
  assert.ok(e.every((x) => x.href === "/mandats"));
});

test("AG et événements : lien vers la source, détail tronqué", () => {
  const ag = elementsAg([{ id: "g", tenue_le: "2025-12-01", lieu: "Salle A", decisions: "x".repeat(300) }, { id: "h", tenue_le: "2025-12-02", lieu: "Salle B", decisions: null }]);
  assert.ok(ag[0].detail!.length <= 160);
  assert.equal(ag[1].detail, "Lieu : Salle B");
  const ev = elementsEvenements([{ id: "e1", titre: "Gala", debut: "2026-03-04T18:00:00Z", lieu: null }]);
  assert.equal(ev[0].href, "/evenements/e1");
  assert.equal(ev[0].date, "2026-03-04");
});

test("documents : date propre sinon dépôt ; filtre par type", () => {
  const docs = elementsDocuments([
    { id: "a", titre: "CR AG", date_doc: "2025-10-04", created_at: "2026-02-01T10:00:00Z" },
    { id: "b", titre: "Devis", date_doc: null, created_at: "2026-02-01T10:00:00Z" },
  ]);
  assert.deepEqual(docs.map((d) => d.date), ["2025-10-04", "2026-02-01"]);
  const mix = [...docs, el("e1", "2026-01-15")];
  assert.equal(construireFrise(mix, null, ["document"]).flatMap((g) => g.elements).length, 2);
  assert.equal(construireFrise(mix, null, null).flatMap((g) => g.elements).length, 3);
});
