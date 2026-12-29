/**
 * The figure as bones, seen from the side and walking to the right: the geometry of `player/Mannequin.vue` as pure
 * functions, for figures of any build. It feeds the pose guides, the grey frames of the lab and painted joints.
 * Origin between the feet, y up is negative, pixels of the figure at full size.
 */
import { gaitAt, kneeOf } from '../core/gait.js';

export const WALK = { stride: 260, lift: 26, planted: .6 };
export const RUN = { stride: 460, lift: 78, planted: .35 };

/** The mannequin's own build. `roll` is how far the foot tips when it lands and pushes off, in degrees; its shoes stay flat. */
export const MANNEQUIN = {
  height: 420, ankle: 12, thigh: 102, shin: 102, hip: 188, bob: 11, jump: 12, lean: 9, roll: 0, swing: .4,
  shoulder: [-2, -326], upperArm: 68, foreArm: 62, hand: 10,
  torso: { top: -352, chest: -300, waist: -235, hem: -124, half: [17, 28, 23, 28] },
  head: { at: [2, -388], radius: [25, 29] },
  width: { thigh: 26, shin: 23, upperArm: 22, foreArm: 19 }, shoe: [-13, 31],
};

const rotate = ([x, y], degrees, [cx, cy]) => {
  const a = degrees * Math.PI / 180;
  return [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
};

/** How far a foot is tipped at `phase`: toes up while it lands, heel up while it pushes off and swings through. */
function rollAt(phase, planted, most) {
  const p = ((phase % 1) + 1) % 1;
  if (p < .12) return -most * .5 * (1 - p / .12);
  if (p < planted - .2) return 0;
  if (p < planted) return most * (p - planted + .2) / .2;
  const swing = (p - planted) / (1 - planted);
  return most * (1 - 1.5 * swing);
}

/** All joints of a walking (or running) figure at `phase` 0–1 of a double step. Index 0 is the near side, 1 the far one. */
export function strideAt(phase, build = MANNEQUIN, running = false) {
  const gait = running ? RUN : WALK;
  const own = { ...gait, ...build.gait?.[running ? 'run' : 'walk'] };
  const { feet, arms: swing, rise } = gaitAt(phase, own);
  const up = running ? rise * (build.bob + build.jump) : rise * build.bob;
  const hip = [0, -build.ankle - build.hip - up];
  const bob = build.bob - up;
  const lean = running ? build.lean : 0;
  const upright = ([x, y]) => rotate([x, y + bob], lean, hip);

  const legs = feet.map(({ ahead, up: lift }, i) => {
    const roll = rollAt(phase + i / 2, own.planted, build.roll);
    // The foot tips over its heel or its ball, so the ankle moves with it and the shoe never sinks into the floor.
    const pivot = roll < 0 ? [build.shoe[0], 0] : [build.shoe[1] * .8, 0];
    const [dx, dy] = rotate([0, -build.ankle], roll, pivot);
    const foot = [ahead + dx, dy - lift];
    return { hip, knee: kneeOf(hip, foot, build.thigh, build.shin), foot, roll };
  });
  const arms = [-1, 1].map((side) => {
    const upper = side * swing * (running ? .8 : build.swing);
    const lower = upper + (running ? 1.4 : .22 + Math.max(0, upper) * .5);
    const [x, y] = [build.shoulder[0], build.shoulder[1] + bob];
    const elbow = [x + build.upperArm * Math.sin(upper), y + build.upperArm * Math.cos(upper)];
    const hand = [elbow[0] + build.foreArm * Math.sin(lower), elbow[1] + build.foreArm * Math.cos(lower)];
    return { shoulder: rotate([x, y], lean, hip), elbow: rotate(elbow, lean, hip), hand: rotate(hand, lean, hip) };
  });
  return { hip, bob, lean, legs, arms, head: upright(build.head.at) };
}

/** Grey for the lab, or near and far limbs in colours nobody can mix up, for the guides. */
export const GREY = {
  line: '#34383e', torso: '#9aa0a8', head: '#c3c7cc', cap: '#53575f',
  near: { leg: '#747a82', arm: '#868c94', hand: '#b9bdc3', shoe: '#4a4e55' }, far: { leg: '#5d626a', arm: '#5d626a', hand: '#8b9097', shoe: '#383b41' },
};
export const GUIDE = {
  line: '#22252a', torso: '#d5d8dc', head: '#eceef0', cap: '#8b9098',
  near: { leg: '#ff8a1f', arm: '#ff8a1f', hand: '#ffc48a', shoe: '#c25a00' }, far: { leg: '#2f7de0', arm: '#2f7de0', hand: '#9cc4f5', shoe: '#124a94' },
};

const n = (value) => value.toFixed(1);
const at = ([x, y]) => `${n(x)} ${n(y)}`;

/** One pose as SVG elements. `behind` lies between the legs, such as a bench; `held` lies in the near hand. */
export function drawPose({ hip, bob, lean, legs, arms, head, gaze = lean }, build = MANNEQUIN, colours = GREY, { behind = '', held = '' } = {}) {
  const { torso, width, shoe, line = 5 } = build;
  const bone = (from, to, thick, colour) => `<path d="M${at(from)}L${at(to)}" stroke="${colour}" stroke-width="${thick}"/>`;
  /** Two bones; both outlines lie below both fillings, so the joint shows no seam. */
  const limb = (a, b, c, thick, thin, fill) => bone(a, b, thick + line, colours.line) + bone(b, c, thin + line, colours.line)
    + bone(a, b, thick, fill) + bone(b, c, thin, fill);
  const leg = (i) => {
    const { knee, foot, roll } = legs[i];
    const { leg: fill, shoe: leather } = colours[i ? 'far' : 'near'];
    const [heel, toe] = shoe;
    const sole = build.ankle;
    return limb(hip, knee, foot, width.thigh, width.shin, fill)
      + `<path transform="translate(${at(foot)}) rotate(${n(roll)})" fill="${leather}" stroke="${colours.line}" stroke-width="3" d="M${heel}-5L${toe * .3}-6Q${toe} 0 ${toe} ${sole * .7}V${sole}H${heel}Z"/>`;
  };
  const arm = (i) => {
    const { shoulder, elbow, hand } = arms[i];
    const { arm: fill, hand: skin } = colours[i ? 'far' : 'near'];
    return limb(shoulder, elbow, hand, width.upperArm, width.foreArm, fill)
      + `<circle cx="${n(hand[0])}" cy="${n(hand[1])}" r="${build.hand}" fill="${skin}" stroke="${colours.line}" stroke-width="2.5"/>`;
  };
  // The hem gives way to the thighs.
  const hemY = torso.hem + bob;
  const thighs = legs.map(({ knee }) => knee[0] * Math.min(1, Math.max(0, (hemY - hip[1]) / (knee[1] - hip[1]))));
  const [top, chest, waist, hem] = torso.half;
  const back = Math.min(-hem, ...thighs.map((x) => x - 15));
  const front = Math.max(hem, ...thighs.map((x) => x + 15));
  const coat = `M${-top} ${torso.top}H${top}Q${chest + 2} ${torso.top + 20} ${chest} ${torso.chest}L${waist} ${torso.waist}`
    + `L${n(front)} ${torso.hem}Q0 ${torso.hem + 7} ${n(back)} ${torso.hem}L${-waist} ${torso.waist}L${-chest} ${torso.chest}Q${-chest - 2} ${torso.top + 20} ${-top} ${torso.top}Z`;
  const [rx, ry] = build.head.radius;
  const { hair } = build;
  const cloud = hair ? `<ellipse cx="${hair.at[0]}" cy="${hair.at[1]}" rx="${hair.radius[0]}" ry="${hair.radius[1]}" fill="${colours.cap}"/>` : '';
  const cap = `<path d="M${n(-rx)} ${n(-ry * .15)}C${n(-rx * 1.1)} ${n(-ry * 1.4)} ${n(rx * 1.1)} ${n(-ry * 1.4)} ${n(rx)} ${n(-ry * .3)}L${n(rx * 1.6)} ${n(-ry * .2)}L${n(rx * .2)} ${n(-ry * .1)}Z" fill="${colours.cap}"/>`;
  const face = `<g transform="translate(${at(head)}) rotate(${n(gaze)})" stroke="${colours.line}" stroke-width="2.5">${cloud}`
    + `<rect x="${n(-rx * .35)}" y="${n(ry * .7)}" width="${n(rx * .7)}" height="${n(ry * .7)}" fill="${colours.head}"/>`
    + `<ellipse rx="${rx}" ry="${ry}" fill="${colours.head}"/>`
    + `<path d="M${n(rx * .93)} ${n(-ry * .1)}L${n(rx * 1.3)} ${n(ry * .22)}L${n(rx * .9)} ${n(ry * .3)}" fill="${colours.head}"/>`
    + `${hair ? '' : cap}</g>`;
  const trunk = `<g transform="rotate(${n(lean)} ${at(hip)}) translate(${n(hip[0])} 0) translate(0 ${n(bob)})"><path d="${coat}" fill="${colours.torso}" stroke="${colours.line}" stroke-width="3"/></g>`;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${arm(1)}${leg(1)}${behind}${leg(0)}${trunk}${face}${held}${arm(0)}</g>`;
}

/** What a frame of a walking figure covers: left, top, width, height around the anchor. */
export const BOX = [-160, -460, 320, 480];

export const svg = (content, [left, top, width, height] = BOX, size = [width, height]) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="${left} ${top} ${width} ${height}">${content}</svg>`;

/** A figure as `figure.json` describes it, with `count` drawn frames for each movement. */
export function drawnFigure(count, build = MANNEQUIN, colours = GREY) {
  const movement = (running) => {
    const { stride, planted } = { ...(running ? RUN : WALK), ...build.gait?.[running ? 'run' : 'walk'] };
    const poses = Array.from({ length: count }, (_, i) => drawPose(strideAt(i / count, build, running), build, colours));
    return {
      stride, box: BOX,
      // Setting off, the planted foot is under the body: the share of the double step at which that is so.
      ...(!running && { start: planted / 2 }),
      frames: poses.map((pose) => `data:image/svg+xml,${encodeURIComponent(svg(pose))}`),
    };
  };
  return { height: build.height, movements: { walk: { side: movement(false) }, run: { side: movement(true) } } };
}
