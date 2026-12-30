import { defineConfig } from '@playwright/test';
import { platformDirectory } from '../../scripts/platform.mjs';

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  outputDir: '../../test-results/desktop',
  webServer: {
    command: 'npm run test:serve:desktop',
    cwd: platformDirectory('test:serve:desktop'),
    url: 'http://127.0.0.1:4310/healthz',
    reuseExistingServer: false,
    timeout: 30_000,
    ...(process.platform === 'win32'
      ? {}
      : { gracefulShutdown: { signal: 'SIGTERM' as const, timeout: 5000 } }),
  },
});
