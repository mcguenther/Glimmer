import { execFile } from 'node:child_process';
import { createReadStream, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { loadFixture } from './loadFixture.js';
import { planPassages } from './passages.js';
import { passageVersion } from './passageVersion.js';
import { readDialogueJson } from './readDialogueJson.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const repo = fileURLToPath(new URL('../..', import.meta.url));
// Forward slashes: a Windows path is otherwise read as string escapes in the generated import.
const repoUrl = repo.replaceAll('\\', '/');
const tracePath = fileURLToPath(new URL('./validatedPlaythrough.json', import.meta.url));
const moduleId = 'virtual:glimmer-playtest';
const type = {
  '.json': 'application/json',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

async function playtest() {
  const git = promisify(execFile);
  const [head, status] = await Promise.all([
    git('git', ['rev-parse', '--short', 'HEAD'], { cwd: repo }),
    git('git', ['status', '--porcelain'], { cwd: repo }),
  ]);
  const revision = head.stdout.trim() + (status.stdout.trim() ? ' + worktree' : '');
  const { fixture, assets, sources } = loadFixture();
  sources.add(tracePath);
  const trace = readDialogueJson(tracePath);
  const passages = { version: passageVersion(fixture, trace), events: trace.events, plans: planPassages(fixture, trace).plans };

  return {
    name: 'glimmer-playtest',
    resolveId(id) { return id === moduleId ? '\0' + moduleId : null; },
    load(id) {
      if (id === '\0' + moduleId) {
        return `import { freezeDialogue } from '/@fs/${repoUrl}src/engine/dialogue.js';
          export const fixture = ${JSON.stringify(fixture)};
          freezeDialogue(fixture.dialogue);
          export const passages = ${JSON.stringify(passages)};
          export const revision = ${JSON.stringify(revision)};`;
      }
    },
    configureServer(server) {
      server.watcher.add([...sources]);
      server.watcher.on('change', (path) => {
        if (sources.has(path)) void server.restart();
      });
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? '').split('?')[0];
        const asset = assets.get(path.slice(1));
        if (!asset) return next();
        response.setHeader('Content-Type', type[extname(asset)]);
        createReadStream(asset).pipe(response);
      });
    },
    generateBundle() {
      for (const [fileName, path] of assets) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(path) });
      }
    },
  };
}

export default defineConfig(async () => ({
  root,
  publicDir: false,
  plugins: [vue(), tailwindcss(), await playtest()],
  server: { host: 'localhost', port: 4401, strictPort: true, fs: { allow: [repo] } },
}));
