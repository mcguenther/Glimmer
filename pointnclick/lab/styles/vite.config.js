import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { singleFile } from '../../tools/singleFile.js';

/** `npx vite --config pointnclick/lab/styles/vite.config.js`, or `npx vite build --config …` for one HTML file in `dist-pnc/styles`. */
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  plugins: [singleFile],
  build: { outDir: '../../../dist-pnc/styles', emptyOutDir: true, assetsInlineLimit: Infinity, modulePreload: false },
  server: { port: 4406, strictPort: true, host: 'localhost' },
});
