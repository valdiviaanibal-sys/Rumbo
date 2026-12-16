import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests', timeout: 60000, retries: 1, reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', ...devices['Pixel 7'], timezoneId: 'America/Punta_Arenas', locale: 'es-CL', ...(process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {}) },
  webServer: { command: 'node build.mjs && npx http-server dist -p 4173 -s', url: 'http://localhost:4173/index.html', reuseExistingServer: true }
});
