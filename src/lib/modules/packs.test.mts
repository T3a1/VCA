import assert from "node:assert/strict";
import { test } from "node:test";
import { MODULES } from "./index.ts";
import { PACKS, packPour } from "./packs.ts";

test("chaque pack ne contient que des modules optionnels connus, fermés par leurs dépendances", () => {
  for (const type of Object.keys(PACKS)) {
    const ids = packPour(type);
    assert.equal(ids.length, new Set(ids).size);
    for (const id of PACKS[type as keyof typeof PACKS]) assert.ok(MODULES.some((m) => m.id === id && m.categorie !== "socle"), `${type}:${id}`);
    for (const id of ids) for (const r of MODULES.find((m) => m.id === id)!.requiert ?? []) assert.ok(ids.includes(r));
  }
  assert.deepEqual(packPour("inconnu"), []);
});
