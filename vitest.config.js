import { defineConfig } from 'vitest/config';

// Unit and content tests only; the browser tests in tests/e2e run with Playwright (npm run test:e2e).
export default defineConfig({
  // Without isolation the workers are reused across files, which saves about half of the run.
  test: { include: ['tests/engine/**/*.test.js', 'tests/content/**/*.test.js', 'tests/tooling/**/*.test.js'], environment: 'node', isolate: false },
});
