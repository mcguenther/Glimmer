import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['pointnclick/tests/*.test.js'], environment: 'node' },
});
