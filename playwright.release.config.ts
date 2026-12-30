import { defineConfig } from '@playwright/test';
import { platformDirectory } from './scripts/platform.mjs';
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
  webServer: [
    {
      command: 'npm run test:serve:release',
      cwd: platformDirectory('test:serve:release'),
      url: 'http://127.0.0.1:5196/healthz',
      reuseExistingServer: false,
      timeout: 45000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    },
    {
      command:
        process.env.WEZUT_TEST_CADDY === '1'
          ? 'caddy run --config deploy/Caddyfile'
          : 'node --import tsx tests/release/serve.ts',
      env: {
        WEB_LISTENER: ':5194',
        WEB_BIND: '127.0.0.1',
        WEB_ROOT: 'apps/web/dist-operations',
        API_UPSTREAM: '127.0.0.1:5196',
      },
      url: 'http://127.0.0.1:5194/sharedapi/healthz',
      reuseExistingServer: false,
      timeout: 45000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    },
  ],
});
