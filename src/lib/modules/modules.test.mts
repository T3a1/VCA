import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { MODULES, moduleDeRoute, modulesVisibles } from "./index.ts";

test("registre : identifiants uniques et pages existantes", () => {
  assert.equal(new Set(MODULES.map((m) => m.id)).size, MODULES.length);
  for (const route of MODULES.flatMap((m) => m.routes)) assert.ok(existsSync(`src/app/(app)${route}`) || existsSync(`src/app${route}`), route);
});

test("socle toujours actif, rôles et choix respectés", () => {
  const ids = modulesVisibles("membre", ["tresorerie", "wiki"]).map((m) => m.id);
  assert.ok(ids.includes("cloud") && ids.includes("wiki"));
  assert.ok(!ids.includes("tresorerie") && !ids.includes("assistant"));
  assert.equal(moduleDeRoute("/cloud/acces")?.id, "cloud");
  assert.equal(moduleDeRoute("/cloudy"), undefined);
});
