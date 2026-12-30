/**
 * A figure made of painted pieces that turn at their joints, as pure geometry. The pieces of a view are laid out in the
 * pose the figure rests in: origin between the feet, up is negative, `height` pixels tall, the side view facing right.
 * `at` is where a piece's joint lies in that pose, `on` the piece it hangs from. Bones are measured from there.
 */
import { gaitAt, kneeOf } from './gait.js';

const DEGREES = 180 / Math.PI;
/** How much shorter a step into the picture looks. */
const DEPTH = 1 / 2.2;
/** How far a running body leans, in degrees, and how high it jumps, as a share of the leg. */
const LEAN = 9;
const JUMP = .06;
const BLINK = { every: 4300, lasts: 130 };
const SYLLABLE_MS = 115;
const GESTURE_MS = 1500;
/** Standing about is calmer than talking. */
const IDLE_MS = 2600;
/** Half a wave of the hand. */
const SWING_MS = 330;

const mix = (a, b, share) => a + (b - a) * share;
/** How far a bone is turned away from hanging straight down, clockwise. */
const turnOf = ([ax, ay], [bx, by]) => Math.atan2(ax - bx, by - ay) * DEGREES;
const lengthOf = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);
/** Always the same number from 0 to 1 for the same `n`. */
const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/** Both legs of a view, near side first, or null if it cannot walk. */
function legsOf(parts) {
  const at = (id) => parts.find((part) => part.id === id)?.at;
  const legs = ['near', 'far'].map((side) => ['thigh', 'shin', 'foot'].map((name) => at(`${name}-${side}`)));
  return legs.flat().every(Boolean) ? legs : null;
}

/** Stride, lift and floor contact of walking and running. `gait` in the data may change them; otherwise the leg decides. */
export function gaitsOf({ parts, gait = {} }) {
  const legs = legsOf(parts);
  if (!legs) return null;
  const [hip, knee, ankle] = legs[0];
  const leg = lengthOf(hip, knee) + lengthOf(knee, ankle);
  return {
    leg,
    walk: { stride: leg * 1.3, lift: leg * .13, planted: .6, ...gait.walk },
    run: { stride: leg * 2.25, lift: leg * .38, planted: .35, ...gait.run },
  };
}

/** How far a foot is tipped: toes up while it lands, heel up while it pushes off and swings through. */
function rollAt(phase, planted, most) {
  const p = ((phase % 1) + 1) % 1;
  if (p < .12) return -most * .5 * (1 - p / .12);
  if (p < planted - .2) return 0;
  if (p < planted) return most * (p - planted + .2) / .2;
  return most * (1 - 1.5 * (p - planted) / (1 - planted));
}

/** The pose the figure should take now: degrees for pieces, and a state for each group of pieces to choose from. */
export function gestureAt({ poses = {}, talk = [], idle = [] }, { time = 0, talking = false, pose, seed = 0 }) {
  // A pose with a second half, such as `wave` and `wave-2`, swings between the two.
  if (pose && poses[pose]) return (Math.floor(time / SWING_MS) % 2 && poses[`${pose}-2`]) || poses[pose];
  if (!talking && idle.length && time) return poses[idle[Math.floor(time / IDLE_MS) % idle.length]] ?? {};
  if (!talking || !talk.length) return poses.rest ?? {};
  return poses[talk[Math.floor(chance(Math.floor(time / GESTURE_MS) + seed) * talk.length)]] ?? {};
}

/** Which piece of each group shows. `show: "mouth:open"` belongs to the group `mouth`; its first piece is the usual one. */
export function shownOf(parts, gesture, { time = 0, talking = false, seed = 0 }) {
  const groups = {};
  for (const { show } of parts) {
    if (!show) continue;
    const [group, state] = show.split(':');
    (groups[group] ??= []).push(state);
  }
  return Object.fromEntries(Object.entries(groups).map(([group, states]) => {
    if (group === 'eyes' && states.includes('shut') && time && (time + seed * 1370) % BLINK.every < BLINK.lasts) return [group, 'shut'];
    if (group === 'mouth' && talking && time) return [group, states[Math.floor(chance(Math.floor(time / SYLLABLE_MS) + seed) * states.length)]];
    return [group, states.includes(gesture[group]) ? gesture[group] : states[0]];
  }));
}

/**
 * Where every piece lies. `kind` is `side`, `toward` or `away`; `phase` 0–1 of a double step; `weight` the share of walking
 * against standing, `haste` of running against walking; `angles` extra degrees for pieces; `time` in ms, 0 for no life.
 */
export function posePuppet(view, { kind = 'side', phase = 0, weight = 0, haste = 0, angles = {}, time = 0, talking = false, seed = 0 }) {
  const { parts } = view;
  const gaits = gaitsOf(view);
  const own = {};
  const fixed = {};
  let sink = 0;
  let lean = 0;
  let swing = 0;

  if (gaits && weight) {
    const { leg, walk, run } = gaits;
    const [slow, fast] = [gaitAt(phase, walk), gaitAt(phase, run)];
    const reach = walk.planted * walk.stride / 2;
    // The body sinks as far as the legs need to reach the floor in front and behind.
    const dip = leg - Math.sqrt(leg * leg - reach * reach) + leg * .01;
    sink = weight * mix(dip * (1 - slow.rise), dip - fast.rise * leg * JUMP, haste);
    if (kind !== 'side') sink = weight * mix(dip * .6 * (1 - slow.rise), -fast.rise * leg * JUMP, haste);
    lean = kind === 'side' ? LEAN * haste * weight : 0;
    swing = mix(slow.arms, fast.arms, haste) * weight;
    legsOf(parts).forEach(([hipAt, kneeAt, ankleAt], i) => {
      const side = i ? 'far' : 'near';
      const ahead = mix(slow.feet[i].ahead, fast.feet[i].ahead, haste) * weight;
      const up = mix(slow.feet[i].up, fast.feet[i].up, haste) * weight;
      const [upper, lower] = [lengthOf(hipAt, kneeAt), lengthOf(kneeAt, ankleAt)];
      const hip = [hipAt[0], hipAt[1] + sink];
      if (kind === 'side') {
        const roll = rollAt(phase + i / 2, mix(walk.planted, run.planted, haste), view.roll ?? 20) * weight;
        // Tipped over its toes or its heel, the ankle rises, so that the shoe never sinks into the floor.
        const foot = [ankleAt[0] + ahead, ankleAt[1] - up - leg * (roll > 0 ? roll * .0045 : -roll * .0025)];
        const knee = kneeOf(hip, foot, upper, lower);
        const hang = parts.find(({ id }) => id === `shin-${side}`).hang ?? 1;
        fixed[`thigh-${side}`] = { at: hip, angle: turnOf(hip, knee) - turnOf(hipAt, kneeAt) };
        fixed[`shin-${side}`] = { at: knee, angle: (turnOf(knee, foot) - turnOf(kneeAt, ankleAt)) * hang };
        fixed[`foot-${side}`] = { at: foot, angle: roll };
      } else {
        // Seen from the front, a bending leg only looks shorter. A slanting one gets its new slant from being squeezed.
        const foot = [ankleAt[0], ankleAt[1] - up + (kind === 'toward' ? 1 : -1) * ahead * DEPTH];
        const stretch = (foot[1] - hip[1]) / (ankleAt[1] - hipAt[1]);
        const knee = [kneeAt[0], hip[1] + (kneeAt[1] - hipAt[1]) * stretch];
        fixed[`thigh-${side}`] = { at: hip, angle: 0, stretch };
        fixed[`shin-${side}`] = { at: knee, angle: 0, stretch };
        fixed[`foot-${side}`] = { at: foot, angle: 0 };
      }
    });
    for (const [side, sign] of [['near', 1], ['far', -1]]) {
      const back = sign * swing;
      if (kind === 'side') {
        own[`upper-arm-${side}`] = back * mix(23, 46, haste);
        own[`forearm-${side}`] = -(Math.max(0, -back) * 14 + 78 * haste * weight + 8 * weight);
      } else own[`upper-arm-${side}`] = back * mix(4, 8, haste);
    }
    own.chest = kind === 'side' ? 0 : swing * 1.5;
    own.head = -lean * .6;
  }
  if (time) {
    const beat = (time / 1000 + seed) * 2 * Math.PI;
    own.head = (own.head ?? 0) + (talking ? Math.sin(beat / 1.1) * 1.6 + Math.sin(beat / .43) * .7 : Math.sin(beat / 5.3) * .8);
  }

  const breath = time ? Math.sin((time / 1000 + seed) * 2 * Math.PI / 3.6) * 1.1 : 0;
  const placed = {};
  const byId = Object.fromEntries(parts.map((part) => [part.id, part]));
  const place = (id) => {
    if (placed[id]) return placed[id];
    const { at, on, sway = 0 } = byId[id];
    const extra = angles[id] ?? 0;
    if (fixed[id]) return (placed[id] = { stretch: 1, ...fixed[id], angle: fixed[id].angle + extra });
    // What sways follows the steps a little late, and stirs by itself while the figure stands.
    const late = sway * (weight * Math.sin(4 * Math.PI * phase - 1.1) + (time ? (1 - weight) * .35 * Math.sin((time / 1000 + seed) * 2 * Math.PI / 4.1 + at[1]) : 0));
    let angle = (own[id] ?? 0) + extra + late;
    if (!on) {
      const upright = !/^(thigh|shin|foot)-/.test(id);
      return (placed[id] = { at: [at[0], at[1] + sink + (upright ? breath : 0)], angle: angle + (upright ? lean : 0), stretch: 1 });
    }
    const parent = place(on);
    const [dx, dy] = [at[0] - byId[on].at[0], (at[1] - byId[on].at[1]) * parent.stretch];
    const a = parent.angle / DEGREES;
    angle += parent.angle;
    return (placed[id] = {
      at: [parent.at[0] + dx * Math.cos(a) - dy * Math.sin(a), parent.at[1] + dx * Math.sin(a) + dy * Math.cos(a)], angle, stretch: 1,
    });
  };
  for (const { id } of parts) place(id);
  return placed;
}

const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

/** Everything that is wrong with the views of a figure, as a list of sentences. */
export function checkFigure({ height, joints = {}, views = {} }) {
  const problems = [];
  if (!(height > 0)) problems.push('needs a height');
  for (const [name, { size, pivot, file }] of Object.entries(joints)) {
    if (!file || !isPoint(size) || !isPoint(pivot)) problems.push(`joints ${name}: needs file, size and pivot`);
  }
  for (const [name, { parts = [], poses = {}, talk = [], idle = [], replaces, frame }] of Object.entries(views)) {
    const say = (sentence) => problems.push(`${name}: ${sentence}`);
    const ids = parts.map(({ id }) => id);
    const groups = new Set(parts.flatMap(({ show }) => (show ? [show.split(':')[0]] : [])));
    if (new Set(ids).size !== ids.length) say('two pieces have the same id');
    for (const { id, picture, at, on, show } of parts) {
      if (!joints[picture]) say(`${id}: there is no picture ${picture} in joints`);
      if (!isPoint(at)) say(`${id}: needs at, the place of its joint`);
      if (on && !ids.includes(on)) say(`${id}: hangs from ${on}, which is not there`);
      if (show && !/^[\w-]+:[\w-]+$/.test(show)) say(`${id}: show must be written like mouth:open`);
      for (let up = on, steps = 0; up; up = parts.find((part) => part.id === up)?.on) if ((steps += 1) > ids.length) { say(`${id}: hangs from itself`); break; }
    }
    for (const [pose, turns] of Object.entries(poses)) {
      // `move` takes the whole figure aside.
      for (const [id, value] of Object.entries(turns)) if (id === 'move') { if (!isPoint(value)) say(`pose ${pose}: move must be [x, y]`); } else if (typeof value === 'number' ? !ids.includes(id) : !groups.has(id)) say(`pose ${pose}: there is no ${id}`);
    }
    for (const pose of [...talk, ...idle]) if (!poses[pose]) say(`talk or idle: there is no pose ${pose}`);
    if (replaces && !(frame?.length === 4 && frame[0] < frame[2] && frame[1] < frame[3])) say('what replaces a picture needs a frame [left, top, right, bottom]');
  }
  return problems;
}
