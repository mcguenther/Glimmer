import { defineConfig } from '@playwright/test';
import { PREVIEW_PORT, READER_PORT, specs } from './tests/groups.js';

// tests/check.js names the spec files to run; without it everything runs.
const selected = process.env.GLIMMER_E2E?.split(',');
const needs = group => !selected || specs().some(spec => spec.group === group && selected.includes(spec.name));

// Browser tests against the built site (npm run build first). They check what a player sees:
// layout at real window sizes, no stray scrollbars, icons inside their tiles, menus, redirects.
export default defineConfig({
  testDir: 'tests/e2e',
  ...(selected && { testMatch: selected.map(name => `**/${name}`) }),
  timeout: 30000,
  retries: 0,
  // Many tests wait on reading or speaking time, so one worker per core pays off on a 4-core machine.
  workers: 4,
  // Terse output: a green run prints almost nothing, failures stay fully readable.
  reporter: 'dot',
  use: { baseURL: 'http://localhost:4400', trace: 'off' },
  // Only the servers the selected specs talk to are started.
  webServer: [
    {
      command: 'npx astro preview --port 4400',
      port: 4400,
      reuseExistingServer: true,
      // Astro detects AI agents and would detach the server, which Playwright reports as an early exit.
      env: { ASTRO_PREVIEW_BACKGROUND: '0' },
    },
    needs('preview') && {
      command: 'npm run dev:p1',
      url: `http://localhost:${PREVIEW_PORT}`,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 2000 },
    },
    needs('reader') && {
      command: 'npm run build:reader && npm run preview:reader',
      url: `http://localhost:${READER_PORT}`,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 2000 },
    },
  ].filter(Boolean),
});
