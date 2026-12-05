import assert from "node:assert/strict";
import { test } from "node:test";
import { sansMarkdown } from "./texte.ts";

test("titres, gras et puces markdown rendus lisibles", () => {
  assert.equal(sansMarkdown("## Priorités\n* **Banque** : 2 * 3"), "Priorités\n- Banque : 2 * 3");
});
