// npm run build && npm run test:e2e   (lit SEED_PASSWORD dans .env.local ; E2E_BASE_URL pour viser un autre site)
import { defineConfig } from "@playwright/test";

const url = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: ".",
  outputDir: "../../test-results",
  timeout: 60_000,
  use: { baseURL: url ?? "http://localhost:3998", locale: "fr-FR", timezoneId: "Europe/Paris" },
  webServer: url ? undefined : { command: "npx next start -p 3998", url: "http://localhost:3998", cwd: "../..", reuseExistingServer: true },
});
