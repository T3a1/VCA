// Fichiers à problème : node --test src/lib/cloud/parsers.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ErreurFichier, parseDocument, TEXTE_MAX } from "./parsers.ts";

const octets = (texte: string) => new TextEncoder().encode(texte);

async function refuse(nom: string, data: Uint8Array, message: RegExp) {
  await assert.rejects(parseDocument(nom, data), (e) => e instanceof ErreurFichier && message.test(e.message), nom);
}

/** PDF valide d'une page sans texte, comme un scan. */
function pdfSansTexte() {
  const objets = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>",
  ];
  let pdf = "%PDF-1.4\n";
  const positions = objets.map((objet, i) => {
    const position = pdf.length;
    pdf += `${i + 1} 0 obj\n${objet}\nendobj\n`;
    return `${String(position).padStart(10, "0")} 00000 n \n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 4\n0000000000 65535 f \n${positions.join("")}trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return octets(pdf);
}

test("fichier vide ou sans texte", async () => {
  await refuse("a.md", new Uint8Array(), /vide/);
  await refuse("a.txt", octets("  \n\n "), /Aucun texte à importer/);
  await refuse("a.json", octets('{"messages":[]}'), /Aucun texte à importer/);
});

test("PDF scanné", async () => {
  await refuse("scan.pdf", pdfSansTexte(), /scanné/);
});

test("fichiers corrompus", async () => {
  await refuse("a.pdf", octets("ceci n'est pas un PDF"), /corrompu/);
  await refuse("a.docx", octets("ceci n'est pas un DOCX"), /corrompu/);
  await refuse("a.txt", new Uint8Array([80, 75, 0, 3]), /binaire/);
  await refuse("a.json", octets("{oups"), /JSON invalide/);
});

test("texte trop long", async () => {
  await refuse("a.txt", octets("a".repeat(TEXTE_MAX + 1)), /trop long/);
});

test("texte en windows-1252 : accents conservés", async () => {
  const { texte } = await parseDocument("a.txt", new Uint8Array([0x72, 0xe9, 0x75, 0x6e, 0x69, 0x6f, 0x6e]));
  assert.equal(texte, "réunion");
});
