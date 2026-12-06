import assert from "node:assert/strict";
import { test } from "node:test";
import { EXTENSIONS, extensionParId, lireValeurs, validerChamp } from "./index.ts";

const webhook = extensionParId("discord")!.champs[0];

test("registre : identifiants uniques, pages de publication cohérentes", () => {
  assert.equal(new Set(EXTENSIONS.map((e) => e.id)).size, EXTENSIONS.length);
  for (const e of EXTENSIONS) assert.ok(e.champs.length > 0, e.id);
});

test("webhook : seul le bon domaine en https est accepté (le serveur appelle cette adresse)", () => {
  assert.equal(validerChamp(webhook, "https://discord.com/api/webhooks/1/abc"), null);
  for (const mauvais of [
    "http://discord.com/api/webhooks/1/abc",
    "https://discord.com.evil.fr/api/webhooks/1/abc",
    "https://evil.fr/discord.com/api/webhooks/1/abc",
    "https://u:p@discord.com/api/webhooks/1/abc",
    "https://discord.com:8443/api/webhooks/1/abc",
    "https://discord.com/autre",
    "http://169.254.169.254/",
    "pas une adresse",
  ]) assert.notEqual(validerChamp(webhook, mauvais), null, mauvais);
});

test("secret laissé vide : l'ancien est gardé ; compte Instagram sans @", () => {
  const discord = extensionParId("discord")!;
  assert.deepEqual(lireValeurs(discord, () => "", ["webhook"]), { valeurs: {} });
  assert.ok(lireValeurs(discord, () => "", []).erreur);
  assert.deepEqual(lireValeurs(extensionParId("instagram")!, () => "@asso.lille").valeurs, { compte: "asso.lille" });
});
