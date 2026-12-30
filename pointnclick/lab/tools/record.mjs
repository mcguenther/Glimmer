/**
 * Takes a picture or a short film of the running lab (`npm run dev:pnc:lab`), with the installed Chrome.
 * `node pointnclick/lab/tools/record.mjs <file.png|.gif|.mp4> ['{"chosen": […], "speed": 50}'] [selector] [seconds]`
 * The JSON sets the lab's own state. Films need ffmpeg; every film frame is computed, so nothing stutters.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [out, state = '{}', selector = 'main', seconds = '4'] = process.argv.slice(2);
if (!out) throw new Error('Name a file.');
const FPS = 25;

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
const problems = [];
page.on('pageerror', (error) => problems.push(error.message));
page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) problems.push(message.text()); });
await page.goto('http://localhost:4405');
await page.evaluate(async (wanted) => {
  Object.assign(window.lab, { playing: false, ...wanted });
  await new Promise((done) => { setTimeout(done, 300); });
  // The live mannequin fades from standing into walking by the clock.
  for (let i = 0; i < 20; i += 1) { window.lab.seek(i); await new Promise(requestAnimationFrame); }
  await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
}, JSON.parse(state));
const target = page.locator(selector).first();

if (out.endsWith('.png')) {
  await page.evaluate(() => window.lab.seek(97.5));
  await target.screenshot({ path: out });
} else {
  const folder = mkdtempSync(join(tmpdir(), 'lab-'));
  const speed = await page.evaluate(() => window.lab.pixelsPerSecond);
  for (let i = 0; i < Number(seconds) * FPS; i += 1) {
    await page.evaluate(([way, ms]) => window.lab.seek(way, ms), [i * speed / FPS, i * 1000 / FPS]);
    await target.screenshot({ path: join(folder, `${String(i).padStart(4, '0')}.png`) });
  }
  const filter = out.endsWith('.gif') ? "scale=960:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" : 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(folder, '%04d.png'), '-filter_complex', filter, out]);
  rmSync(folder, { recursive: true });
}
await browser.close();
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exitCode = 1; }
