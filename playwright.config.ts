import { defineConfig, devices } from "@playwright/test";
import { testPassword } from "./src/test/passwords";

// Una sola contrasena para todos los workers (el admin e2e es una cuenta compartida); se hereda por entorno.
process.env.E2E_PASSWORD ??= testPassword();

const port = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "movil",
      use: {
        ...devices["Pixel 7"],
        launchOptions: {
          executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
        },
      },
    },
  ],
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    // R-USR-35: el e2e comprueba el acceso de un admin definido por ADMIN_EMAILS.
    env: { ...(process.env as Record<string, string>), ADMIN_EMAILS: "admin-e2e@example.com", AUTH_RATE_LIMIT: "off" },
  },
});
