import assert from "node:assert/strict";
import { test } from "node:test";
import { dansLePreavis, joursRestants, parUrgence } from "./regles.ts";

const maintenant = new Date("2026-12-05T23:30:00Z"); // déjà le 6 à Paris

test("compte les jours à l'heure de Paris", () => {
  assert.equal(joursRestants("2026-12-08", maintenant), 2);
  assert.equal(joursRestants("2026-12-01", maintenant), -5);
});

test("signale un contrat dans son préavis et trie par urgence", () => {
  assert.equal(dansLePreavis("2027-01-05", 30, maintenant), true);
  assert.equal(dansLePreavis("2027-03-01", 30, maintenant), false);
  assert.deepEqual(parUrgence([{ reste: 3 }, { reste: -1 }]), [{ reste: -1 }, { reste: 3 }]);
});
