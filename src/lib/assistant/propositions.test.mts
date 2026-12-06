import assert from "node:assert/strict";
import { test } from "node:test";
import { extraireJson, lireCommande, parserProposition, validerProposition } from "./propositions.ts";

test("extraction du JSON entouré de texte ou de ```", () => {
  assert.deepEqual(extraireJson('```json\n{"titre":"a"}\n```'), { titre: "a" });
  assert.equal(extraireJson("pas de json"), null);
  assert.equal(extraireJson("{cassé"), null);
});

test("tâche : date valide gardée, date invalide ignorée, titre obligatoire", () => {
  const p = parserProposition("tache", '{"titre":"Relancer la mairie","echeance":"2027-01-15","responsable":"Hugo"}');
  assert.deepEqual(p, { type: "tache", titre: "Relancer la mairie", echeance: "2027-01-15", responsableId: null, responsableNom: "Hugo" });
  assert.equal((parserProposition("tache", '{"titre":"x","echeance":"demain"}') as { echeance: string | null }).echeance, null);
  assert.equal(parserProposition("tache", '{"titre":" "}'), null);
});

test("réunion : date et heure obligatoires ; annonce : message obligatoire", () => {
  assert.equal(parserProposition("reunion", '{"titre":"Bureau","debut":"vendredi"}'), null);
  assert.equal(parserProposition("reunion", '{"titre":"Bureau","debut":"2027-01-15T18:30","lieu":""}')?.type, "reunion");
  assert.equal(parserProposition("annonce", '{"titre":"Gala"}'), null);
});

test("une proposition renvoyée par le navigateur est revalidée", () => {
  assert.equal(validerProposition("tache", { titre: "x", responsableId: "pas-un-uuid" }) !== null, true);
  assert.equal((validerProposition("tache", { titre: "x", responsableId: "pas-un-uuid" }) as { responsableId: string | null }).responsableId, null);
  assert.equal(validerProposition("inconnu", { titre: "x" }), null);
});

test("commande @action", () => {
  assert.deepEqual(lireCommande("@Créer une tâche relancer la mairie vendredi"), { type: "tache", texte: "relancer la mairie vendredi" });
  assert.equal(lireCommande("Que dois-je préparer ?"), null);
  assert.equal(lireCommande("@publier une annonce x")?.type, "annonce");
});
