import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

/** `npm run build:pnc` makes one HTML file with everything in it, to publish as a private page. */
const singleFile = {
  name: 'single-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html'];
    const styles = [], scripts = [];
    for (const [name, file] of Object.entries(bundle)) {
      if (file === page) continue;
      if (name.endsWith('.css')) styles.push(file.source);
      else if (file.type === 'chunk') scripts.push(file.code.replaceAll('</script', '<\\/script'));
      else throw new Error(`${name} does not fit into the page`);
      delete bundle[name];
    }
    page.source = page.source.replace(/<script type="module"[^>]*><\/script>|<link rel="stylesheet"[^>]*>/g, '')
      .replace('</head>', () => `<style>${styles.join('')}</style></head>`)
      .replace('</body>', () => `<script type="module">${scripts.join('')}</script></body>`);
  },
};

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  plugins: [vue(), singleFile],
  build: { outDir: '../dist-pnc', emptyOutDir: true, assetsInlineLimit: Infinity, modulePreload: false },
  server: { port: 4403, strictPort: true, host: 'localhost' },
});
