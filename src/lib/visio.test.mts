// Visio des réunions : node --test src/lib/visio.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { nomSalle, urlSalle } from "./visio.ts";

const ID1 = "11111111-1111-4111-8111-111111111111";
const ID2 = "22222222-2222-4222-8222-222222222222";

test("salle stable pour un même id, au bon format", () => {
  const salle = nomSalle(ID1, "secret");
  assert.equal(salle, nomSalle(ID1, "secret"));
  assert.match(salle, /^assohub-[0-9a-f]{20}$/);
});

test("salle différente pour deux ids et deux secrets", () => {
  assert.notEqual(nomSalle(ID1, "secret"), nomSalle(ID2, "secret"));
  assert.notEqual(nomSalle(ID1, "secret"), nomSalle(ID1, "autre"));
  assert.throws(() => nomSalle(ID1, ""));
});

test("URL encodée avec le nom affiché", () => {
  const url = urlSalle("assohub-abc", { nom: 'Léa "Prez" Martin' });
  assert.ok(url.startsWith("https://meet.jit.si/assohub-abc#"));
  assert.ok(!/[ "]/.test(url));
  const fragment = new URLSearchParams(url.split("#")[1]);
  assert.equal(JSON.parse(fragment.get("userInfo.displayName")!), 'Léa "Prez" Martin');
  assert.equal(fragment.get("config.prejoinConfig.enabled"), "true");
  assert.equal(fragment.get("config.startWithAudioMuted"), "false");
});

test("caméra coupée par défaut, allumée si demandé", () => {
  const sans = new URLSearchParams(urlSalle("s", { nom: "A" }).split("#")[1]);
  const avec = new URLSearchParams(urlSalle("s", { nom: "A", camera: true }).split("#")[1]);
  assert.equal(sans.get("config.startWithVideoMuted"), "true");
  assert.equal(avec.get("config.startWithVideoMuted"), "false");
});
