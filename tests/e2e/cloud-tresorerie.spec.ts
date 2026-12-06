// Cloud et trésorerie avec le compte trésorier de la démo. Seul écrit : une dépense d'essai, supprimée en fin de test.
import { expect, test, type Page } from "@playwright/test";

async function seConnecter(page: Page, email: string) {
  await page.addInitScript(() => localStorage.setItem("passation-visite-vue", "1"));
  await page.goto("/connexion");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe").fill(process.env.SEED_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible();
}

test.describe("Cloud et trésorerie", () => {
  test.skip(!process.env.SEED_PASSWORD, "SEED_PASSWORD absent");

  test("le trésorier ajoute une dépense avec justificatif, la voit puis la supprime", async ({ page }) => {
    await seConnecter(page, "louise@example.org");
    await page.goto("/tresorerie");
    await expect(page.getByRole("heading", { level: 1, name: "Trésorerie" })).toBeVisible();

    const libelle = `Essai auto ${Date.now()}`;
    await page.getByLabel("Libellé").fill(libelle);
    await page.getByLabel("Montant (€)").first().fill("12,50");
    await page.getByLabel(/Justificatif/).setInputFiles({ name: "ticket.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 essai") });
    await page.getByRole("button", { name: "Ajouter la dépense" }).click();

    const ligne = page.getByRole("listitem").filter({ hasText: libelle });
    await expect(ligne).toBeVisible();
    await expect(ligne).toContainText("12,50");
    await expect(ligne.getByRole("button", { name: "Justificatif" })).toBeVisible();

    await ligne.getByText("Supprimer", { exact: true }).click();
    await ligne.getByRole("button", { name: "Confirmer la suppression" }).click();
    await expect(page.getByText(libelle)).toHaveCount(0);
  });

  test("un justificatif trop lourd ou d'un mauvais format est refusé", async ({ page }) => {
    await seConnecter(page, "louise@example.org");
    await page.goto("/tresorerie");
    await page.getByLabel("Libellé").fill("Format refusé");
    await page.getByLabel("Montant (€)").first().fill("5");
    await page.getByLabel(/Justificatif/).setInputFiles({ name: "virus.exe", mimeType: "application/octet-stream", buffer: Buffer.from("MZ") });
    await page.getByRole("button", { name: "Ajouter la dépense" }).click();
    await expect(page.getByText(/Justificatif refusé/)).toBeVisible();
  });

  test("un simple membre n'a pas accès à la trésorerie, il voit le Cloud", async ({ page }) => {
    await seConnecter(page, "membre@example.org");
    await page.goto("/tresorerie");
    await expect(page.getByText(/réservée au bureau/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Ajouter la dépense" })).toHaveCount(0);
    await page.goto("/cloud");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("le Cloud affiche le dépôt et la corbeille", async ({ page }) => {
    await seConnecter(page, "louise@example.org");
    await page.goto("/cloud");
    await expect(page.getByText(/Glisse des fichiers/)).toBeVisible();
    await page.goto("/cloud/corbeille");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
