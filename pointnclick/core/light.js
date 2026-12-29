/**
 * How the light falls on a figure, from its place in the picture alone, so it changes smoothly as the figure walks.
 * Each entry of `figureLight` is a gradient along `x` or `y` (`stops: [[position, brightness, warmth], …]`), a soft
 * spot (`at`, `radius: [x, y]`) or an area (`box`, `feather`). Brightness multiplies, warmth (-1 cool … 1 warm) adds.
 */
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

function between(stops, position) {
  const next = stops.findIndex(([at]) => at >= position);
  if (next === 0) return stops[0].slice(1);
  if (next < 0) return stops.at(-1).slice(1);
  const [from, to] = [stops[next - 1], stops[next]];
  const share = (position - from[0]) / (to[0] - from[0]);
  return [1, 2].map((i) => from[i] + (to[i] - from[i]) * share);
}

/** How much of a spot or an area reaches the point, 0 to 1. */
function reach({ at, radius, box, feather = 40 }, [x, y]) {
  if (at) return smooth(1 - Math.hypot((x - at[0]) / radius[0], (y - at[1]) / radius[1]));
  const [left, top, right, bottom] = box;
  return smooth(.5 + Math.min(x - left, right - x, y - top, bottom - y) / feather);
}

export function lightAt(entries, point) {
  let brightness = 1;
  let warmth = 0;
  for (const entry of entries) {
    if (entry.stops) {
      const [b, w] = between(entry.stops, point[entry.along === 'y' ? 1 : 0]);
      brightness *= b;
      warmth += w;
    } else {
      const share = reach(entry, point);
      brightness *= 1 + ((entry.brightness ?? 1) - 1) * share;
      warmth += (entry.warmth ?? 0) * share;
    }
  }
  return { brightness, warmth: Math.min(1, Math.max(-1, warmth)) };
}

/** The light as a CSS filter; works on any drawing of a figure. */
export function lightFilter({ brightness, warmth }) {
  const b = brightness.toFixed(2);
  const w = Math.abs(warmth).toFixed(2);
  if (b === '1.00' && w === '0.00') return '';
  // Cool light only takes colour away. Turning the hue would turn a painted face blue.
  return warmth < 0 ? `brightness(${b}) saturate(${(1 - w * .8).toFixed(2)})`
    : `brightness(${b}) sepia(${(w * .9).toFixed(2)}) saturate(${(1 + Number(w)).toFixed(2)})`;
}
