import { defineConfig, devices } from '@playwright/test';

const url = 'http://127.0.0.1:3100';
const existingServer = process.env.TEST_BASE_URL;

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: existingServer ?? url,
    trace: 'retain-on-failure',
  },
  webServer: existingServer ? undefined : {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3100',
    url,
    timeout: 60_000,
  },
});
