// Récap hebdo : node --test src/lib/recap/index.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { composerRecap, formaterJour, jourParis, plusJours } from "./index.ts";

const base = { asso: "BDE Lumière", evenements: [], taches: [], echeances: [] };

test("rien à dire : récap vide, aucun texte", () => {
  const r = composerRecap(base, "2026-12-07");
  assert.equal(r.vide, true);
  assert.equal(r.discord, "");
  assert.equal(r.texte, "");
});

test("sections triées par date, retards signalés, sections vides omises", () => {
  const r = composerRecap(
    {
      ...base,
      evenements: [
        { titre: "Soirée", debut: "2026-12-12T19:00:00Z", lieu: "Foyer" },
        { titre: "Réunion", debut: "2026-12-08T17:30:00Z", lieu: null },
      ],
      taches: [
        { titre: "Réserver la salle", echeance: "2026-12-09", responsable: "Léa" },
        { titre: "Relancer le trésorier", echeance: "2026-12-05", responsable: null },
      ],
    },
    "2026-12-07",
  );
  assert.equal(r.vide, false);
  assert.ok(r.discord.indexOf("Réunion") < r.discord.indexOf("Soirée"));
  assert.ok(r.discord.indexOf("Relancer") < r.discord.indexOf("Réserver"));
  assert.match(r.discord, /en retard depuis le sam\. 5 déc\./);
  assert.match(r.discord, /Réunion/);
  assert.match(r.discord, /18:30/); // 17h30 UTC = 18h30 à Paris en décembre
  assert.match(r.discord, /\(Foyer\)/);
  assert.doesNotMatch(r.discord, /Échéances/);
  assert.match(r.texte, /^Récap de la semaine pour BDE Lumière/);
  assert.match(r.texte, /- .*Réserver la salle \(Léa\)/);
});

test("un titre ne peut ni mentionner @everyone ni casser le Markdown", () => {
  const r = composerRecap(
    { ...base, evenements: [{ titre: "@everyone **gagne**\nligne 2", debut: "2026-12-08T10:00:00Z", lieu: null }] },
    "2026-12-07",
  );
  assert.doesNotMatch(r.discord, /@everyone/);
  assert.doesNotMatch(r.discord, /\*\*gagne\*\*/);
  assert.ok(!r.discord.includes("ligne 2\n"));
});

test("les longues listes sont tronquées et le message tient dans les 2000 caractères de Discord", () => {
  const taches = Array.from({ length: 80 }, (_, i) => ({
    titre: `Tâche numéro ${i} avec un intitulé assez long pour remplir le message`,
    echeance: "2026-12-10",
    responsable: null,
  }));
  const r = composerRecap({ ...base, taches }, "2026-12-07");
  assert.ok(r.discord.length <= 2000);
  assert.match(r.discord, /… et 72 autre\(s\)/);
});

test("dates : jour civil à Paris et décalage de jours", () => {
  assert.equal(jourParis(new Date("2026-12-07T23:30:00Z")), "2026-12-08"); // minuit passé à Paris
  assert.equal(plusJours(new Date("2026-12-28T10:00:00Z"), 7), "2027-01-04");
  assert.equal(formaterJour("2026-12-08"), "mar. 8 déc.");
});

test("contrats, subventions et frais en attente apparaissent dans le récap", () => {
  const vide = { asso: "BDE", evenements: [], taches: [], echeances: [] };
  const r = composerRecap(
    {
      ...vide,
      contrats: [{ intitule: "Assurance RC", echeance: "2027-01-31", preavis: "2026-12-09" }],
      subventions: [{ titre: "CVEC", echeance: "2026-12-05" }],
      fraisEnAttente: 3,
    },
    "2026-12-07",
  );
  assert.equal(r.vide, false);
  assert.match(r.texte, /préavis jusqu'au mer\. 9 déc\..*Assurance RC/);
  assert.match(r.texte, /compte rendu en retard depuis le sam\. 5 déc\. : CVEC/);
  assert.match(r.texte, /3 notes de frais à valider/);
  assert.equal(composerRecap({ ...vide, fraisEnAttente: 0 }, "2026-12-07").vide, true);
});
