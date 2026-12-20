import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const REPO_ROOT = path.resolve(__dirname, '../..');
const useSandboxChromium = process.env.AIFORGE_SANDBOX_CHROMIUM === '1';

export default defineConfig({
  testDir: __dirname,
  testMatch: ['**/*.spec.ts'],
  fullyParallel: false,
  workers: process.env.PLAYWRIGHT_WORKERS
    ? Math.min(2, Math.max(1, Number(process.env.PLAYWRIGHT_WORKERS) || 1))
    : 1,
  retries: 0,
  timeout: 90_000,
  expect: {
    timeout: 20_000,
  },
  use: {
    baseURL:
      process.env.BASE_URL ??
      (useSandboxChromium ? 'http://aiforge.local:3000' : 'http://127.0.0.1:3000'),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(useSandboxChromium
      ? {
          launchOptions: {
            executablePath: '/usr/bin/chromium',
            args: [
              '--no-sandbox',
              '--disable-setuid-sandbox',
              '--disable-dev-shm-usage',
              '--host-resolver-rules=MAP aiforge.local 127.0.0.1',
              '--unsafely-treat-insecure-origin-as-secure=http://aiforge.local:3000',
            ],
          },
        }
      : {}),
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer:
    process.env.AIFORGE_NO_WEBSERVER === '1'
      ? undefined
      : {
          command: 'npm run start',
          cwd: REPO_ROOT,
          url: 'http://127.0.0.1:3000/dashboard',
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
        },
});
