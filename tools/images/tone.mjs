/**
 * Adjusts the colours of a cut-out picture without painting it again; shape and transparency stay.
 *
 * Usage: node tools/images/tone.mjs <in.webp> <out.webp> [--saturation 0.95] [--brightness 0.98] [--brass] [--trim]
 * `--saturation` and `--brightness` work like the CSS filters of the same name.
 * `--brass` turns dark, colourless metal into brass: lightness picks a tone from dark brown to pale gold, so brush
 * strokes and highlights stay. What is warm already stays as it is.
 * `--trim` cuts off the empty border and prints where the rest was: x, y, width, height.
 */
import sharp from 'sharp';

const [input, output, ...options] = process.argv.slice(2);
if (!output) { console.error('usage: node tools/images/tone.mjs <in> <out> [--saturation n] [--brightness n] [--brass] [--trim]'); process.exit(2); }
const option = name => (options.includes(name) ? Number(options[options.indexOf(name) + 1]) : 1);
const [saturation, brightness] = [option('--saturation'), option('--brightness')];
const brass = options.includes('--brass');

/** From shadow to highlight, taken from the brass of the figures. */
const tones = [[0, 26, 15, 8], [.22, 90, 49, 17], [.48, 170, 106, 35], [.74, 222, 161, 70], [1, 250, 226, 160]];
function toneOf(light) {
  const next = Math.max(1, tones.findIndex(([at]) => at >= light));
  const [from, to] = [tones[next - 1], tones[next]];
  const share = (light - from[0]) / (to[0] - from[0]);
  return [1, 2, 3].map(i => from[i] + (to[i] - from[i]) * share);
}
const clamp = (value, max = 1) => Math.min(Math.max(value, 0), max);

const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  if (!data[i + 3]) continue;
  let rgb = [data[i], data[i + 1], data[i + 2]];
  if (brass) {
    const light = (rgb[0] * .3 + rgb[1] * .59 + rgb[2] * .11) / 255;
    // Iron holds hardly more red than blue, brass a lot.
    const iron = 1 - clamp(((rgb[0] - rgb[2]) / Math.max(...rgb, 1) - .3) / .25);
    const target = toneOf(clamp((light - .04) * 1.75));
    rgb = rgb.map((value, c) => value + (target[c] - value) * iron);
  }
  const grey = rgb[0] * .213 + rgb[1] * .715 + rgb[2] * .072;
  rgb.forEach((value, c) => { data[i + c] = clamp(Math.round((grey + (value - grey) * saturation) * brightness), 255); });
}
let picture = sharp(data, { raw: info });
if (options.includes('--trim')) {
  let [left, top, right, bottom] = [info.width, info.height, 0, 0];
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 8) continue;
    const [x, y] = [(i >> 2) % info.width, Math.floor((i >> 2) / info.width)];
    [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
  }
  const box = { left, top, width: right - left + 1, height: bottom - top + 1 };
  picture = picture.extract(box);
  console.log(output, Object.values(box).join(', '));
}
await picture.webp({ quality: 90 }).toFile(output);
