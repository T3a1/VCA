// Parcours d'import sur les données de démo : node --test src/lib/cloud/*.test.mts
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { decouper } from "./chunks.ts";
import { masquer } from "./masking.ts";
import { parseDocument } from "./parsers.ts";

const SEED = new URL("../../../seed/docs/", import.meta.url);
const fichiers = readdirSync(SEED, { recursive: true, encoding: "utf8" }).filter((f) => /\.(md|json|txt)$/.test(f));

async function importer(fichier: string) {
  const parsed = await parseDocument(fichier, readFileSync(new URL(fichier, SEED)));
  return { ...parsed, ...masquer(parsed.texte) };
}

test("tous les fichiers de démo se lisent, sans donnée sensible restante", async () => {
  assert.ok(fichiers.length >= 15, `seulement ${fichiers.length} fichiers trouvés`);
  for (const fichier of fichiers) {
    const { texte } = await importer(fichier);
    assert.ok(texte.length > 0, fichier);
    assert.doesNotMatch(texte, /[\w.+-]+@[\w-]+\.\w+/, `email dans ${fichier}`);
    assert.doesNotMatch(texte, /\b0[1-9](?:[ .-]?\d{2}){4}\b/, `téléphone dans ${fichier}`);
    assert.doesNotMatch(texte, /FR\d{2} ?\d{4}/, `IBAN dans ${fichier}`);
    assert.ok(decouper(texte).length > 0, fichier);
  }
});

test("export Discord : format normalisé et date du dernier message", async () => {
  const { source, texte, dateDoc } = await importer("exports/discord_bde_bureau.json");
  assert.equal(source, "discord");
  assert.match(texte, /^\[2024-03-18 09:12\] camille: /);
  assert.match(dateDoc ?? "", /^\d{4}-\d{2}-\d{2}$/);
});

test("export WhatsApp : détecté et numéro du DJ masqué", async () => {
  const { source, texte, dateDoc, rapport } = await importer("exports/whatsapp_bde_gala.txt");
  assert.equal(source, "whatsapp");
  assert.equal(dateDoc, "2026-03-14");
  assert.equal(rapport.telephone, 1);
  assert.match(texte, /Son numéro : \[TÉLÉPHONE MASQUÉ\]/);
});

test("devis et passation trésorerie : contacts et IBAN masqués, prix et consignes gardés", async () => {
  const devis = await importer("bde/2026-01_devis_traiteur_gala.md");
  assert.deepEqual(devis.rapport, { email: 1, telephone: 1 });

  const tresorerie = await importer("bde/procedure_passation_tresorerie.md");
  assert.deepEqual(tresorerie.rapport, { iban: 1 });
  assert.match(tresorerie.texte, /mot de passe par message : utiliser le coffre/);
});

test("secrets masqués, montants et dates intacts", () => {
  assert.equal(masquer("mdp : Azerty123!").texte, "mdp : [MOT DE PASSE MASQUÉ]");
  assert.equal(masquer("token: abcdef123456789").texte, "token: [SECRET MASQUÉ]");
  const neutre = "Budget 2026 : 1 250 € le 12/01/2026 18:04, 260 couverts";
  assert.equal(masquer(neutre).texte, neutre);
});

test("format inconnu et JSON invalide refusés", async () => {
  await assert.rejects(parseDocument("photo.png", new Uint8Array(1)), /non pris en charge/);
  await assert.rejects(parseDocument("export.json", new TextEncoder().encode("{")), /JSON invalide/);
});
