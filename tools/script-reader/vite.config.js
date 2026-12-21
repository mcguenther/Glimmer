import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { defineConfig } from 'vite';
import { loadFixture } from '../playtest-p1/loadFixture.js';
import { readDialogueJson } from '../playtest-p1/readDialogueJson.js';
import { createReader, traceSource } from './reader.js';
import { renderReader } from './renderReader.js';
import { changedLanguages } from './authoringSources.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const repo = fileURLToPath(new URL('../../', import.meta.url));
const tracePath = fileURLToPath(new URL('../../' + traceSource, import.meta.url));
const git = promisify(execFile);

async function scriptReader() {
  const [head, status] = await Promise.all([
    git('git', ['rev-parse', 'HEAD'], { cwd: repo }),
    git('git', ['status', '--porcelain'], { cwd: repo }),
  ]);
  const revision = head.stdout.trim();
  const worktree = Boolean(status.stdout.trim());
  return {
    name: 'glimmer-script-reader',
    async transformIndexHtml(html, context) {
      const { fixture } = loadFixture();
      const reader = createReader(fixture, readDialogueJson(tracePath));
      const lang = context.filename.endsWith('/en.html') ? 'en' : 'de';
      const review = await changedLanguages(Object.values(fixture.dialogue.lines), revision, repo);
      return html.replace('<!-- SCRIPT -->', () => renderReader(reader, lang, revision, worktree || Boolean(review.size), review));
    },
  };
}

export default defineConfig(async () => ({
  root,
  base: './',
  publicDir: false,
  plugins: [await scriptReader()],
  server: { host: 'localhost', port: 4402, strictPort: true },
  preview: { host: 'localhost', port: 4402, strictPort: true },
  build: {
    rolldownOptions: {
      input: ['index.html', 'en.html'].map(file => fileURLToPath(new URL(file, import.meta.url))),
    },
  },
}));
