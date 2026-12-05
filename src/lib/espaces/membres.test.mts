import assert from "node:assert/strict";
import { test } from "node:test";
import { laisseSansBureau } from "./membres.ts";

const asso = [
  { id: "a", role: "bureau" },
  { id: "b", role: "membre" },
];

test("protège le dernier membre du bureau", () => {
  assert.equal(laisseSansBureau(asso, "a", "membre"), true);
  assert.equal(laisseSansBureau(asso, "a", null), true);
  assert.equal(laisseSansBureau(asso, "a", "bureau"), false);
});

test("laisse modifier les autres, ou un bureau parmi plusieurs", () => {
  assert.equal(laisseSansBureau(asso, "b", null), false);
  assert.equal(laisseSansBureau([...asso, { id: "c", role: "bureau" }], "a", null), false);
});
