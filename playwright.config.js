import { defineConfig } from '@playwright/test';

// Browser tests against the built site (npm run build first). They check what a player sees:
// layout at real window sizes, no stray scrollbars, icons inside their tiles, menus, redirects.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  retries: 0,
  // Many tests wait on reading or speaking time, so a third worker pays off even on a 4-core machine.
  workers: 3,
  // Terse output: a green run prints almost nothing, failures stay fully readable.
  reporter: 'dot',
  use: { baseURL: 'http://localhost:4400', trace: 'off' },
  webServer: [
    {
      command: 'npx astro preview --port 4400',
      port: 4400,
      reuseExistingServer: true,
      // Astro detects AI agents and would detach the server, which Playwright reports as an early exit.
      env: { ASTRO_PREVIEW_BACKGROUND: '0' },
    },
    {
      command: 'npm run dev:p1',
      url: 'http://localhost:4401',
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 2000 },
    },
    {
      command: 'npm run build:reader && npm run preview:reader',
      url: 'http://localhost:4402',
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 2000 },
    },
  ],
});
