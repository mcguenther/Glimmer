import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.js',
  reporter: 'dot',
  use: { baseURL: 'http://localhost:4403', trace: 'off', viewport: { width: 1366, height: 768 } },
  webServer: {
    command: 'npm run dev:pnc',
    // Playwright starts in this folder, the script belongs to the root.
    cwd: '..',
    url: 'http://localhost:4403',
    reuseExistingServer: true,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 2000 },
  },
});
