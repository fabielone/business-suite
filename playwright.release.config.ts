import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/release',
  workers: 1,
  timeout: 75000,
  expect: { timeout: 8000 },
  reporter: 'list',
  use: {
    actionTimeout: 8000,
    browserName: 'chromium',
    viewport: { width: 1280, height: 900 },
    baseURL: 'http://127.0.0.1:5194',
    screenshot: 'only-on-failure',
    trace: 'off',
  },
  webServer: {
    command: 'node --import tsx tests/release/serve.ts',
    url: 'http://127.0.0.1:5194/sharedapi/healthz',
    reuseExistingServer: false,
    timeout: 45000,
  },
});
