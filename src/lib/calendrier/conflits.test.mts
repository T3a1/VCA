// Détection des conflits de dates : node --test src/lib/calendrier/conflits.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { motifConflit, suggererDate, type Event } from "./conflits.ts";

function event(debut: string, fin: string, lieu: string | null = null): Event {
  return { id: "1", asso_id: "a", espace_id: "e", titre: "Soirée", lieu, debut, fin };
}
const gala = event("2027-01-22T19:00:00Z", "2027-01-22T23:00:00Z", "Gymnase du campus");

test("même lieu au même moment, accents et casse ignorés", () => {
  const motif = motifConflit(gala, new Date("2027-01-22T20:00:00Z"), new Date("2027-01-22T21:00:00Z"), "gymnase  DU campus");
  assert.equal(motif, "lieu");
});

test("même soirée après minuit, mais pas le lendemain soir", () => {
  assert.equal(motifConflit(gala, new Date("2027-01-23T00:30:00Z"), new Date("2027-01-23T02:00:00Z")), "soir");
  assert.equal(motifConflit(gala, new Date("2027-01-23T19:00:00Z"), new Date("2027-01-23T23:00:00Z")), null);
});

test("propose la semaine suivante à la même heure", () => {
  const libre = suggererDate([gala], new Date(gala.debut), new Date(gala.fin), gala.lieu);
  assert.equal(libre?.debut.toISOString(), "2027-01-29T19:00:00.000Z");
});

test("garde l'heure de Paris au passage à l'heure d'été", () => {
  const libre = suggererDate([], new Date("2027-03-26T19:00:00Z"), new Date("2027-03-26T21:00:00Z"));
  assert.equal(libre?.debut.toISOString(), "2027-04-02T18:00:00.000Z");
});

test("la suggestion évite vacances et partiels", () => {
  // 11 décembre 2026 + 7 j serait libre ; + 14 j et suivants tombent en vacances puis en partiels.
  const libre = suggererDate([], new Date("2026-12-18T19:00:00Z"), new Date("2026-12-18T21:00:00Z"));
  assert.equal(libre?.debut.toISOString(), "2027-01-22T19:00:00.000Z");
});
