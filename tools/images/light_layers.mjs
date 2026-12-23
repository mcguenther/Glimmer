// Takes changed light out of a repainted copy of a picture, as layers that lie over the original in the browser.
// See codex.md, "Light as layers". All positions are pixels of the original.
//
// The settings file holds one entry per layer, named after <new.webp>.
//
// node tools/images/light_layers.mjs shade <original> <repainted> <new.webp> <settings.json> [shade-below.webp]
//   What became darker, for mix-blend-mode: multiply. The original keeps its size, details and removable items.
//   { "keep": [x0, x1], "drift": [[x, dx, dy], ...], "items": [[x0, y0, x1, y1], ...], "reach": 14 }
//   keep: left of x0 nothing changes, from x1 on everything counts. drift: how far the copy has slipped at some x.
//   items: boxes of removable items or closed windows, whose own shape must not be left behind in the light.
//   reach: how far (px of a 1376 wide copy) the light around them is spread into them. Raise it for large boxes.
//   shade-below: a layer that always lies under the new one. Its shade is not counted twice.
// node tools/images/light_layers.mjs cover <original> <repainted> <new.webp> <settings.json>
//   A piece of the copy with soft edges, for light that brightens: a multiplied dark original only shows its noise.
//   { "box": [x0, y0, x1, y1], "fade": [left, top, right, bottom] }
import { readFileSync } from 'node:fs';
import { parse } from 'node:path';
import sharp from 'sharp';

const [mode, original, repainted, output, settingsFile, below] = process.argv.slice(2);
if (!settingsFile || !['shade', 'cover'].includes(mode)) { console.log('node light_layers.mjs shade|cover <original> <repainted> <new.webp> <settings.json> [shade-below.webp]'); process.exit(2); }
const settings = JSON.parse(readFileSync(settingsFile, 'utf8'))[parse(output).name];
if (!settings) throw new Error(`${settingsFile}: no entry ${parse(output).name}`);
const full = await sharp(original).metadata();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / ((b - a) || 1))); return t * t * (3 - 2 * t); };
const report = ({ size, width, height }) => console.log(output, `${width}x${height}`, `${Math.round(size / 1024)} KB`);

if (mode === 'cover') {
  // The piece keeps the resolution of the copy; the browser scales it to its box.
  const { width, height } = await sharp(repainted).metadata();
  const [sx, sy] = [width / full.width, height / full.height];
  const [left, top, right, bottom] = settings.box.map((value, i) => Math.round(value * (i % 2 ? sy : sx)));
  const { data, info } = await sharp(repainted).extract({ left, top, width: right - left, height: bottom - top })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const fade = settings.fade.map((value, i) => value * (i % 2 ? sy : sx));
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const edges = [x + 0.5, y + 0.5, info.width - x - 0.5, info.height - y - 0.5];
    data[4 * (y * info.width + x) + 3] = Math.round(255 * edges.reduce((alpha, distance, i) => alpha * (fade[i] ? smooth(0, fade[i], distance) : 1), 1));
  }
  const box = [left / sx, top / sy, right / sx, bottom / sy];
  report(await sharp(data, { raw: info }).webp({ quality: 90, smartSubsample: true, alphaQuality: 100 }).toFile(output));
  console.log('box in the original', box.map(value => Number(value.toFixed(1))).join(', '));
  process.exit();
}

const { keep, drift = [[0, 0, 0]], items = [], reach = 14 } = settings;
const W = 1376, H = Math.round(full.height * W / full.width), scale = W / full.width;

const pixels = async file => Float32Array.from(await sharp(file).resize(W, H, { fit: 'fill' }).removeAlpha().raw().toBuffer());

/** Three box blurs in each direction, close to a Gaussian of the given width. */
function blur(source, sigma, channels = 3) {
  const r = Math.max(1, Math.round(sigma));
  let from = source, to = new Float32Array(source.length);
  const pass = (length, lines, step, jump) => {
    for (let line = 0; line < lines; line++) for (let c = 0; c < channels; c++) {
      const at = k => line * jump + Math.min(length - 1, Math.max(0, k)) * step + c;
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += from[at(k)];
      for (let k = 0; k < length; k++) { to[at(k)] = sum / (2 * r + 1); sum += from[at(k + r + 1)] - from[at(k - r)]; }
    }
    [from, to] = [to, from === source ? new Float32Array(source.length) : from];
  };
  for (let i = 0; i < 3; i++) { pass(W, H, channels, W * channels); pass(H, W, W * channels, channels); }
  return from;
}

function moved(source) {
  const at = (x) => {
    let k = drift.findIndex(([px]) => px >= x);
    if (k < 0) return drift.at(-1).slice(1);
    if (k === 0) return drift[0].slice(1);
    const [a, b] = [drift[k - 1], drift[k]], t = (x - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  const result = new Float32Array(source.length);
  for (let x = 0; x < W; x++) {
    const [dx, dy] = at(x / scale).map(value => value * scale);
    for (let y = 0; y < H; y++) {
      const u = Math.min(W - 1.001, Math.max(0, x + dx)), v = Math.min(H - 1.001, Math.max(0, y + dy));
      const [i, j] = [Math.floor(u), Math.floor(v)], [s, t] = [u - i, v - j];
      for (let c = 0; c < 3; c++) {
        const p = (a, b) => source[3 * (b * W + a) + c];
        result[3 * (y * W + x) + c] = (p(i, j) * (1 - s) + p(i + 1, j) * s) * (1 - t) + (p(i, j + 1) * (1 - s) + p(i + 1, j + 1) * s) * t;
      }
    }
  }
  return result;
}

const [before, after] = [await pixels(original), moved(await pixels(repainted))];
if (below) (await pixels(below)).forEach((value, i) => { before[i] *= value / 255; });
const [soft, softAfter] = [blur(before, 2), blur(after, 2)];
const light = soft.map((value, i) => (softAfter[i] + 1) / (value + 1));

// Under a removable item the light continues from its surroundings.
if (items.length) {
  const inside = new Float32Array(W * H);
  for (const box of items) {
    const [x0, y0, x1, y1] = box.map(value => value * scale);
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) inside[y * W + x] = 1;
  }
  const outside = blur(inside.map(value => 1 - value), reach, 1);
  const spread = blur(light.map((value, i) => value * (1 - inside[Math.floor(i / 3)])), reach);
  const edge = blur(inside, 3, 1);
  for (let i = 0; i < light.length; i++) {
    const p = Math.floor(i / 3);
    if (outside[p] > 0.001) light[i] += (spread[i] / outside[p] - light[i]) * edge[p];
  }
}
for (let i = 0; i < light.length; i++) light[i] = 1 + (light[i] - 1) * smooth(keep[0], keep[1], (Math.floor(i / 3) % W) / scale);

const shade = Uint8Array.from(light, value => Math.round(255 * Math.min(1, Math.max(0, value))));
report(await sharp(shade, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 90, smartSubsample: true }).toFile(output));
