import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { singleFile } from '../tools/singleFile.js';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  plugins: [vue(), singleFile],
  build: { outDir: '../../dist-pnc/lab', emptyOutDir: true, assetsInlineLimit: Infinity, modulePreload: false },
  server: { port: 4405, strictPort: true, host: 'localhost' },
});
