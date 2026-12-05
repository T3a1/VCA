import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDocument } from "./parsers.ts";

const octets = (texte: string) => new TextEncoder().encode(texte);

test("mail multipart en quoted-printable avec en-têtes encodés", async () => {
  const mail = [
    "Subject: =?utf-8?Q?Devis_gala_r=C3=A9vis=C3=A9?=",
    "From: Traiteur <contact@exemple.fr>",
    "Date: Mon, 12 Jan 2026 18:04:00 +0100",
    'Content-Type: multipart/mixed; boundary="x"',
    "",
    "--x",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: quoted-printable",
    "",
    "Voici le devis demand=C3=A9.",
    "--x",
    "Content-Type: text/plain",
    "Content-Disposition: attachment; filename=a.txt",
    "",
    "PIECE JOINTE",
    "--x--",
  ].join("\r\n");
  const doc = await parseDocument("devis.eml", octets(mail));
  assert.match(doc.texte, /Objet : Devis gala révisé/);
  assert.match(doc.texte, /Voici le devis demandé\./);
  assert.doesNotMatch(doc.texte, /PIECE JOINTE/);
  assert.equal(doc.dateDoc, "2026-01-12");
});

test("fichier journalier Slack", async () => {
  const jour = [
    { type: "message", ts: "1736700000.0", user_profile: { real_name: "Hugo" }, text: "Salle &amp; traiteur <https://x.fr|devis>" },
    { type: "message", subtype: "channel_join", ts: "1736700001.0", text: "a rejoint" },
  ];
  const doc = await parseDocument("general.json", octets(JSON.stringify(jour)));
  assert.match(doc.texte, /Hugo: Salle & traiteur devis \(https:\/\/x\.fr\)/);
  assert.doesNotMatch(doc.texte, /rejoint/);
});
