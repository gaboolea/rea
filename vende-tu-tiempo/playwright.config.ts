import { defineConfig } from "@playwright/test";
// Requiere `npm run db:start` y `npm run build`. Usa el correo local (Mailpit).
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  retries: 0,
  reporter: "list",
  fullyParallel: true,
  workers: 3,
  expect: { timeout: 12_000 },
  use: {
    baseURL: "http://localhost:3000",
    locale: "es-CL",
    timezoneId: "America/Santiago",
    screenshot: "only-on-failure",
    launchOptions: process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  },
  webServer: {
    command: "npm run start",
    url: "http://localhost:3000/robots.txt",
    reuseExistingServer: true,
  },
});
