/** Sawing along a plank with a Japanese pull saw, as joints for `drawPose`: the near knee on the plank, both hands at the handle. */
import { kneeOf } from '../core/gait.js';

/** The plank's top and ends, the point where the saw enters it, the angle of the saw in degrees and its parts' lengths. */
export const BENCH = { top: -100, thick: 12, from: -62, to: 190, cut: 85, angle: 30, blade: 74, handle: 84 };
export const SAW_BOX = [-250, -440, 720, 480];

const along = (from, by) => { const a = BENCH.angle * Math.PI / 180; return [from[0] + by * Math.cos(a), from[1] + by * Math.sin(a)]; };

/** `pulled` 0 (arms out) to 1 (drawn to the body); `lift` holds the saw above the plank before the first stroke. */
export function sawingAt(pulled, build, lift = 0) {
  const heel = along([BENCH.cut, BENCH.top - lift], -10 - pulled * 46);
  const hands = [along(heel, -58), along(heel, -14)];
  const hip = [-20 - pulled * 7, -181];
  const shoulder = [hip[0] + 70 - pulled * 6, hip[1] - 43 - pulled * 5];
  const arms = hands.map((hand) => ({ shoulder, elbow: kneeOf(shoulder, hand, build.upperArm, build.foreArm, 1), hand }));
  const knee = [-15, BENCH.top - 20];
  return {
    pose: {
      hip, bob: hip[1] + build.ankle + build.hip + build.bob, lean: 60 - pulled * 4,
      legs: [{ hip, knee, foot: [-95, -118], roll: 80 }, { hip, knee: kneeOf(hip, [12, -build.ankle], build.thigh, build.shin), foot: [12, -build.ankle], roll: 0 }],
      arms, head: [shoulder[0] + 50, shoulder[1] - 50], gaze: 22,
    },
    saw: { heel, tip: along(heel, BENCH.blade), end: along(heel, -BENCH.handle) },
  };
}

const at = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

export function drawBench() {
  const { top, thick, from, to } = BENCH;
  const trestle = (x) => `<path d="M${x - 9} ${top + thick}L${x - 22} 0H${x - 8}L${x} ${top + thick + 14}L${x + 8} 0H${x + 22}L${x + 9} ${top + thick}Z" fill="#a8855c" stroke="#22252a" stroke-width="3"/>`;
  return `${trestle(from + 34)}${trestle(to - 16)}<rect x="${from}" y="${top}" width="${to - from}" height="${thick}" fill="#d9b98a" stroke="#22252a" stroke-width="3"/>`;
}

export const drawSaw = ({ heel, tip, end }) => `<g stroke-linecap="round"><path d="M${at(end)}L${at(heel)}" stroke="#22252a" stroke-width="11"/><path d="M${at(end)}L${at(heel)}" stroke="#e8d5a8" stroke-width="7"/>`
  + `<path d="M${at(heel)}L${at(tip)}" stroke="#22252a" stroke-width="17" stroke-linecap="butt"/><path d="M${at(heel)}L${at(tip)}" stroke="#dfe6ea" stroke-width="12" stroke-linecap="butt"/></g>`;
