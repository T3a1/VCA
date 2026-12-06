import assert from "node:assert/strict";
import { test } from "node:test";
import { AGENTS, agentDe, agentsPourPostes, memeNom, postesDe, parserLivrable, textePost, validerLivrable } from "./index.ts";

test("post : hashtags nettoyés, dédoublonnés, préfixés", () => {
  const l = parserLivrable("post", '```json\n{"legende":"Gala !","hashtags":["gala","#gala","bde asso"," "],"visuel":"affiche"}\n```');
  assert.ok(l && l.action === "post");
  assert.deepEqual(l.hashtags, ["#gala", "#bdeasso"]);
  assert.equal(textePost(l), "Gala !\n\n#gala #bdeasso");
});

test("subvention : titre et dossier obligatoires, montant borné", () => {
  assert.equal(validerLivrable("subvention", { titre: "x" }), null);
  const l = validerLivrable("subvention", { titre: "CVEC", dossier: "d", montant: "1500.456" });
  assert.equal(l && l.action === "subvention" && l.montant, 1500.46);
  assert.equal((validerLivrable("subvention", { titre: "a", dossier: "d", montant: -5 }) as { montant: number }).montant, 0);
});

test("billetterie : capacité entière positive", () => {
  assert.equal(validerLivrable("billetterie", { capacite: 0 }), null);
  assert.equal((validerLivrable("billetterie", { capacite: 149.6, explication: "e" }) as { capacite: number }).capacite, 150);
});

test("tarifs : au moins un tarif valide, prix borné", () => {
  assert.equal(validerLivrable("tarifs", { tarifs: [] }), null);
  const l = validerLivrable("tarifs", { tarifs: [{ nom: "Étudiant", prix: "5", places: 100 }, { nom: "", prix: 3 }, { nom: "Hors prix", prix: -1 }, { nom: "Ext", prix: 8.456, places: 0 }], explication: "e" });
  assert.ok(l && l.action === "tarifs");
  assert.deepEqual(l.tarifs, [{ nom: "Étudiant", prix: 5, places: 100 }, { nom: "Ext", prix: 8.46, places: null }]);
});

test("chaque action appartient à un agent", () => {
  assert.equal(agentDe("post")?.id, "communication");
  assert.equal(agentDe("billetterie")?.id, "tresorier");
  assert.equal(validerLivrable("inconnu", { titre: "x" }), null);
});

test("réunion : date et heure obligatoires, points nettoyés", () => {
  assert.equal(validerLivrable("reunion", { titre: "Prépa", debut: "lundi" }), null);
  const l = validerLivrable("reunion", { titre: "Prépa", debut: "2027-01-12T18:30", lieu: "", points: [{ titre: "Budget", minutes: 15 }, { titre: " " }, { titre: "Com", minutes: "x" }] });
  assert.ok(l && l.action === "reunion");
  assert.deepEqual(l.points, [{ titre: "Budget", minutes: 15 }, { titre: "Com", minutes: null }]);
});

test("rétroplanning : au moins une tâche, date invalide ignorée", () => {
  assert.equal(validerLivrable("retroplanning", { taches: [] }), null);
  const l = validerLivrable("retroplanning", { taches: [{ titre: "Réserver la salle", echeance: "2027-01-05" }, { titre: "Affiches", echeance: "bientôt" }] });
  assert.ok(l && l.action === "retroplanning");
  assert.deepEqual(l.taches.map((t) => t.echeance), ["2027-01-05", null]);
});

test("sponsoring : objet et corps obligatoires ; chaque agent a des actions uniques", () => {
  assert.equal(validerLivrable("sponsoring", { objet: "x" }), null);
  assert.equal(validerLivrable("sponsoring", { objet: "x", corps: "y" })?.action, "sponsoring");
  const ids = AGENTS.flatMap((a) => a.actions.map((x) => x.id));
  assert.equal(new Set(ids).size, ids.length);
});

test("noms : prénom seul, nom complet, accents", () => {
  assert.equal(memeNom("Hugo", "Hugo Martin"), true);
  assert.equal(memeNom("léa roy", "Lea Roy"), true);
  assert.equal(memeNom("Hugo Durand", "Hugo Martin"), false);
  assert.equal(memeNom("", "Hugo"), false);
});

test("postes en cours et agents visibles", () => {
  const mandats = [
    { poste: "Trésorier", personne: "Hugo Martin", debut: "2026-09-01", fin: null },
    { poste: "Secrétaire", personne: "Hugo Martin", debut: "2025-09-01", fin: "2026-06-30" },
    { poste: "Président", personne: "Léa Roy", debut: "2026-09-01", fin: "2027-06-30" },
  ];
  assert.deepEqual(postesDe(mandats, "Hugo Martin", "2026-12-08"), ["Trésorier"]);
  assert.deepEqual(agentsPourPostes(["Trésorier"]), ["tresorier"]);
  assert.deepEqual(agentsPourPostes(["Responsable communication", "Secrétaire"]), ["communication", "secretaire", "passation"]);
  assert.equal(agentsPourPostes(["Président"]), null);
  assert.equal(agentsPourPostes([]), null);
  assert.equal(agentsPourPostes(["Mascotte"]), null);
});

test("résumé et passation : champs obligatoires, listes bornées", () => {
  assert.equal(validerLivrable("resume", { titre: "x" }), null);
  const r = validerLivrable("resume", { bilan: "Bonne semaine", vigilance: ["a", " ", 3], priorites: ["b"] });
  assert.ok(r && r.action === "resume");
  assert.equal(r.titre, "Résumé de la semaine");
  assert.deepEqual(r.vigilance, ["a"]);
  assert.equal(validerLivrable("passation", { poste: "Trésorier" }), null);
  const p = validerLivrable("passation", { poste: "Trésorier", resume: "r", taches: [{ titre: "Transférer la banque", echeance: "2027-01-10" }, { titre: "" }], contacts: ["Banque"] });
  assert.ok(p && p.action === "passation");
  assert.deepEqual(p.taches, [{ titre: "Transférer la banque", echeance: "2027-01-10" }]);
});

test("direction voit tous les agents ; chaque action est portée par un agent", () => {
  assert.equal(agentsPourPostes(["Vice-président"]), null);
  assert.equal(agentDe("resume")?.id, "president");
  assert.equal(agentDe("passation")?.id, "passation");
});
