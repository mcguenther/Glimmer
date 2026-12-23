import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { defineConfig } from 'vite';
import { loadFixture } from '../playtest-p1/loadFixture.js';
import { readDialogueJson } from '../playtest-p1/readDialogueJson.js';
import { createReader, traceSource } from './reader.js';
import { renderReader } from './renderReader.js';
import { changedLanguages } from './authoringSources.js';
import { configureLocalSave, localSavePath } from './localDialogueSave.js';
import { draftLines, loadDraft } from './draft.js';
import { renderDraft, renderDraftError } from './renderDraft.js';
import reviewNotes from './reviewNotes.json' with { type: 'json' };

const root = fileURLToPath(new URL('.', import.meta.url));
const repo = fileURLToPath(new URL('../../', import.meta.url));
const tracePath = fileURLToPath(new URL('../../' + traceSource, import.meta.url));
const git = promisify(execFile);

async function checkout() {
  const [head, status] = await Promise.all([
    git('git', ['rev-parse', 'HEAD'], { cwd: repo }),
    git('git', ['status', '--porcelain'], { cwd: repo }),
  ]);
  return { revision: head.stdout.trim(), worktree: Boolean(status.stdout.trim()) };
}

async function scriptReader() {
  const buildCheckout = await checkout();
  let waitForSave;
  return {
    name: 'glimmer-script-reader',
    configureServer(server) {
      if (server.config.server.host === 'localhost') waitForSave = configureLocalSave(server, repo);
    },
    async transformIndexHtml(html, context) {
      const { revision, worktree } = waitForSave ? await checkout() : buildCheckout;
      await waitForSave?.();
      const { fixture } = loadFixture();
      const savePath = waitForSave ? localSavePath : undefined;
      const script = body => html.replace('<!-- SCRIPT -->', () => body);
      if (context.filename.endsWith('/draft.html')) {
        // A broken draft is reported on its page and leaves the game script usable.
        try {
          const draft = loadDraft();
          const review = await changedLanguages(draftLines(draft), revision, repo);
          return script(renderDraft({ draft, notes: reviewNotes, fixture, revision,
            worktree: worktree || Boolean(review.size), changed: review, localSavePath: savePath }));
        } catch (error) {
          return script(renderDraftError(error));
        }
      }
      const reader = createReader(fixture, readDialogueJson(tracePath));
      const lang = context.filename.endsWith('/en.html') ? 'en' : 'de';
      const review = await changedLanguages(Object.values(fixture.dialogue.lines), revision, repo);
      return script(renderReader(reader, lang, revision, worktree || Boolean(review.size), review, savePath));
    },
  };
}

export default defineConfig(async () => ({
  root,
  base: './',
  // The game preview runs beside the reader and keeps its own optimized dependencies.
  cacheDir: fileURLToPath(new URL('../../node_modules/.vite/script-reader', import.meta.url)),
  publicDir: false,
  plugins: [await scriptReader()],
  server: { host: 'localhost', port: 4402, strictPort: true },
  preview: { host: 'localhost', port: 4402, strictPort: true },
  build: {
    rolldownOptions: {
      input: ['index.html', 'en.html', 'draft.html'].map(file => fileURLToPath(new URL(file, import.meta.url))),
    },
  },
}));
