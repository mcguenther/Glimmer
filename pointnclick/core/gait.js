/**
 * The legs of a walking figure as pure geometry. The step follows the way walked: a foot on the floor moves back
 * exactly as far as the body moves on, so it never slides. Lengths are in pixels of the figure at full size.
 */
/** Share of a double step in which a foot is on the floor. */
const PLANTED = .6;

/** One foot at `phase` (0–1) of a double step of length `stride`: how far ahead of the hip, and how high. */
export function footAt(phase, stride, lift) {
  const p = ((phase % 1) + 1) % 1;
  const reach = PLANTED * stride;
  if (p < PLANTED) return { ahead: reach / 2 - p * stride, up: 0 };
  const swing = (p - PLANTED) / (1 - PLANTED);
  const eased = swing - Math.sin(2 * Math.PI * swing) / (2 * Math.PI);
  return { ahead: -reach / 2 + reach * eased, up: lift * Math.sin(Math.PI * swing) };
}

/** Both feet and the swing of the arms after `travelled` pixels. */
export function gaitAt(travelled, { stride, lift }) {
  const phase = travelled / stride;
  return {
    feet: [footAt(phase, stride, lift), footAt(phase + .5, stride, lift)],
    arms: Math.cos(2 * Math.PI * phase),
    // Highest while one leg carries the body, lowest while both feet are on the floor.
    rise: (1 - Math.cos(4 * Math.PI * (phase - PLANTED / 2 + .25))) / 2,
  };
}

/** The knee between hip and foot for two bones. It bends towards `side` (1: ahead). Too far apart, the leg is straight. */
export function kneeOf([hx, hy], [fx, fy], thigh, shin, side = 1) {
  const dx = fx - hx, dy = fy - hy;
  const span = Math.max(1e-6, Math.hypot(dx, dy));
  const reach = Math.min(span, thigh + shin);
  const along = (thigh * thigh - shin * shin + reach * reach) / (2 * reach);
  const off = Math.sqrt(Math.max(0, thigh * thigh - along * along)) * side;
  return [hx + (dx * along + dy * off) / span, hy + (dy * along - dx * off) / span];
}
