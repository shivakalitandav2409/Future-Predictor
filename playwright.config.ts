import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: /.*\.spec\.ts/,
  timeout: 60000,
  use: {
    baseURL: 'http://127.0.0.1:8788',
    headless: true,
    launchOptions: {
      executablePath: '/usr/bin/chromium',
    },
  },
});
