// Parcours principal, en lecture seule : le seul envoi est un événement en conflit, qui n'est pas enregistré.
import { expect, test } from "@playwright/test";

test("accueil public, connexion refusée puis réussie, modules et alerte de conflit", async ({ page }) => {
  const motDePasse = process.env.SEED_PASSWORD;
  test.skip(!motDePasse, "SEED_PASSWORD absent");

  await page.addInitScript(() => localStorage.setItem("passation-visite-vue", "1"));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/connexion");
  await page.getByLabel("Email").fill("tom@example.org");
  await page.getByLabel("Mot de passe").fill("mauvais-mot-de-passe");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page.getByText("Email ou mot de passe incorrect.")).toBeVisible();

  await page.getByLabel("Email").fill("tom@example.org");
  await page.getByLabel("Mot de passe").fill(motDePasse!);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible();

  for (const chemin of ["/cloud", "/wiki", "/assistant", "/calendrier", "/calendrier/obligations", "/passation"]) {
    await page.goto(chemin);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${chemin}$`));
  }

  // Suppose les données de démo : un tournoi occupe le gymnase le 22/01/2027.
  await page.goto("/evenements/nouveau");
  await page.getByLabel("Titre").fill("Essai automatique");
  await page.getByLabel("Lieu").fill("Gymnase du campus");
  await page.getByLabel("Début").fill("2027-01-22T19:00");
  await page.getByLabel("Fin").fill("2027-01-22T22:00");
  await page.getByRole("button", { name: "Créer l'événement" }).click();
  await expect(page.getByText("Conflit détecté")).toBeVisible();
});
