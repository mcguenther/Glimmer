/**
 * Every sound of the kit, computed as samples: no files, nothing to download. Each function takes the sample rate and
 * gives an array between -1 and 1. Short sounds start and end at zero; loops join without a click.
 */
const TAU = 2 * Math.PI;

/** A fixed noise, so a sound can be measured and sounds the same everywhere. */
function noiseFrom(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1;
  };
}

/** One-pole low-pass at `hz`. */
function lowPass(rate, hz) {
  const share = 1 - Math.exp(-TAU * hz / rate);
  let value = 0;
  return (x) => { value += share * (x - value); return value; };
}

const buffer = (rate, seconds) => new Float32Array(Math.ceil(rate * seconds));

/** Adds a tone that dies away, such as a knock on wood. `slide` lets the pitch fall from a multiple of `hz`. */
function tone(out, rate, { at = 0, hz, decay, level, attack = .004, slide = 1 }) {
  const start = Math.round(at * rate);
  let phase = 0;
  for (let i = 0; start + i < out.length; i += 1) {
    const t = i / rate;
    if (t > decay * 7) break;
    phase += TAU * hz * (1 + (slide - 1) * Math.exp(-t / .012)) / rate;
    out[start + i] += level * Math.sin(phase) * Math.min(1, t / attack) * Math.exp(-t / decay);
  }
}

/** Adds noise between `from` and `to` Hz: rustle, scrape, air. */
function hiss(out, rate, { at = 0, from = 0, to, decay, level, attack = .004, seed = 1 }) {
  const random = noiseFrom(seed);
  const [a, b, c] = [lowPass(rate, to), lowPass(rate, to), lowPass(rate, from || 1)];
  const start = Math.round(at * rate);
  for (let i = 0; start + i < out.length; i += 1) {
    const t = i / rate;
    if (t > attack + decay * 7) break;
    const dull = b(a(random()));
    out[start + i] += level * (from ? dull - c(dull) : dull) * Math.min(1, t / attack) * Math.exp(-Math.max(0, t - attack) / decay);
  }
}

/** A wooden bar: the tone and two partials that die sooner. */
function bar(out, rate, { at = 0, hz, level, decay = .12 }) {
  tone(out, rate, { at, hz, level, decay, attack: .006 });
  tone(out, rate, { at, hz: hz * 3.93, level: level * .18, decay: decay * .25, attack: .004 });
  tone(out, rate, { at, hz: hz * 9.2, level: level * .04, decay: decay * .12, attack: .003 });
}

/** Zero at both ends, and never louder than `peak`. */
function finish(out, rate, peak) {
  const fadeIn = Math.round(rate * .002), fadeOut = Math.round(rate * .02);
  let max = 0;
  for (let i = 0; i < out.length; i += 1) {
    out[i] *= Math.min(1, i / fadeIn, (out.length - 1 - i) / fadeOut);
    max = Math.max(max, Math.abs(out[i]));
  }
  if (max) for (let i = 0; i < out.length; i += 1) out[i] *= peak / max;
  return out;
}

// Small speakers lose what is very deep, so each thud has its body between 150 and 500 Hz.
const STEPS = {
  // Boards answer: a hollow knock above the thud.
  wood(out, rate, seed) {
    tone(out, rate, { hz: 105, slide: 1.7, decay: .032, level: .6 });
    tone(out, rate, { hz: 218, decay: .028, level: .6 });
    tone(out, rate, { hz: 365, decay: .016, level: .34 });
    hiss(out, rate, { to: 1100, decay: .011, level: .55, seed });
  },
  // Stone is short and dry, with a little grit.
  stone(out, rate, seed) {
    tone(out, rate, { hz: 125, slide: 2, decay: .02, level: .65 });
    hiss(out, rate, { from: 150, to: 1300, decay: .014, level: 1.7, seed });
    hiss(out, rate, { at: .012, from: 900, to: 2600, decay: .012, level: .22, seed: seed + 9 });
  },
  grass(out, rate, seed) {
    tone(out, rate, { hz: 70, decay: .03, level: .5, attack: .01 });
    hiss(out, rate, { from: 350, to: 1800, decay: .045, attack: .018, level: .75, seed });
  },
};

export const SURFACES = Object.keys(STEPS);
export const step = (rate, surface, seed = 1) => {
  const out = buffer(rate, .24);
  STEPS[surface](out, rate, seed);
  return finish(out, rate, .2);
};

/** The sounds of actions by name, each with its length and loudest point. */
const SHORT = {
  take: [.45, .16, (out, rate) => {
    bar(out, rate, { hz: 392, level: .7, decay: .07 });
    bar(out, rate, { at: .085, hz: 587, level: .8, decay: .1 });
  }],
  open: [.55, .2, (out, rate) => {
    tone(out, rate, { hz: 130, slide: 1.5, decay: .05, level: .8 });
    hiss(out, rate, { at: .05, from: 200, to: 900, attack: .14, decay: .07, level: .9, seed: 5 });
    tone(out, rate, { at: .3, hz: 98, decay: .04, level: .7 });
    tone(out, rate, { at: .3, hz: 240, decay: .025, level: .25 });
  }],
  repair: [1.2, .18, (out, rate) => {
    [0, .12, .22].forEach((at, i) => {
      tone(out, rate, { at, hz: 240 + i * 30, decay: .018, level: .5 });
      hiss(out, rate, { at, from: 500, to: 2200, decay: .008, level: .35, seed: 11 + i });
    });
    [[.38, 392], [.47, 494], [.56, 587]].forEach(([at, hz]) => bar(out, rate, { at, hz, level: .55, decay: .2 }));
  }],
  refuse: [.5, .15, (out, rate) => {
    bar(out, rate, { hz: 220, level: .8, decay: .07 });
    bar(out, rate, { at: .13, hz: 174.6, level: .8, decay: .09 });
  }],
  knock: [.75, .5, (out, rate) => { for (const at of [0, .19, .38]) { bar(out, rate, { at, hz: 210, level: .9, decay: .05 }); hiss(out, rate, { at, to: 1800, decay: .012, level: .5 }); } }],
  // Things in a drawer that is pulled and shaken.
  rattle: [1.1, .16, (out, rate) => {
    hiss(out, rate, { from: 180, to: 800, attack: .25, decay: .06, level: .5, seed: 41 });
    [0, .09, .21, .27, .42, .55, .63].forEach((at, i) => {
      tone(out, rate, { at, hz: [620, 840, 510, 930, 700, 560, 880][i], decay: .011, level: .3 });
      tone(out, rate, { at: at + .01, hz: 170, decay: .02, level: .45 });
    });
  }],
  // It glides shut and meets the wood.
  drawer: [.9, .18, (out, rate) => {
    hiss(out, rate, { from: 150, to: 700, attack: .38, decay: .035, level: 1, seed: 44 });
    tone(out, rate, { at: .42, hz: 118, slide: 1.5, decay: .05, level: .9 });
    tone(out, rate, { at: .42, hz: 260, decay: .03, level: .3 });
  }],
  switch: [.16, .14, (out, rate) => {
    tone(out, rate, { hz: 1250, decay: .005, level: .6, attack: .001 });
    tone(out, rate, { at: .035, hz: 760, decay: .008, level: .7, attack: .001 });
    hiss(out, rate, { at: .035, from: 900, to: 3000, decay: .004, level: .3, seed: 46 });
  }],
  // A finger on wet glass.
  squeak: [1.9, .05, (out, rate) => {
    [0, .16, .34, .5, .72, .95, 1.12, 1.3, 1.5].forEach((at, i) => {
      tone(out, rate, { at, hz: 900 + (i * 370) % 520, slide: 1.2, decay: .022, level: .5, attack: .02 });
      hiss(out, rate, { at, from: 700, to: 2200, attack: .05, decay: .02, level: .5, seed: 50 + i });
    });
  }],
  // Three steps on a wooden stair, coming nearer.
  stairs: [1.3, .2, (out, rate) => [0, .4, .8].forEach((at, i) => {
    tone(out, rate, { at, hz: 110, slide: 1.6, decay: .035, level: .5 + i * .2 });
    tone(out, rate, { at, hz: 235, decay: .026, level: .4 + i * .15 });
    hiss(out, rate, { at, to: 1000, decay: .012, level: .3 + i * .15, seed: 60 + i });
  })],
  reply: [.22, .09, (out, rate) => bar(out, rate, { hz: 330, level: .8, decay: .04 })],
  door: [.8, .22, (out, rate) => {
    tone(out, rate, { hz: 420, decay: .012, level: .25 });
    hiss(out, rate, { from: 600, to: 2500, decay: .008, level: .3, seed: 7 });
    hiss(out, rate, { at: .08, from: 100, to: 600, attack: .2, decay: .09, level: .9, seed: 8 });
    tone(out, rate, { at: .36, hz: 82, slide: 1.6, decay: .07, level: .9 });
    tone(out, rate, { at: .36, hz: 205, decay: .035, level: .25 });
  }],
};

export const NAMES = Object.keys(SHORT);
export const short = (rate, name) => {
  const [seconds, peak, make] = SHORT[name];
  const out = buffer(rate, seconds);
  make(out, rate);
  return finish(out, rate, peak);
};

/** Soft noise without a seam: the end is blended into the beginning. `deep` makes it darker. */
function bed(rate, seconds, { to, peak, seed, deep = 0 }) {
  const random = noiseFrom(seed);
  const [a, b, c] = [lowPass(rate, to), lowPass(rate, to), lowPass(rate, deep || 1)];
  const out = buffer(rate, seconds);
  const seam = Math.round(rate);
  const source = new Float32Array(out.length + seam);
  for (let i = 0; i < source.length; i += 1) {
    const value = b(a(random()));
    source[i] = deep ? value - c(value) : value;
  }
  let max = 0;
  for (let i = 0; i < out.length; i += 1) {
    const share = Math.min(1, i / seam);
    out[i] = source[i] * Math.sqrt(share) + (i < seam ? source[out.length + i] * Math.sqrt(1 - share) : 0);
    max = Math.max(max, Math.abs(out[i]));
  }
  for (let i = 0; i < out.length; i += 1) out[i] *= peak / max;
  return out;
}

export const roomTone = (rate) => bed(rate, 7, { to: 260, deep: 45, peak: .022, seed: 21 });
export const wind = (rate) => bed(rate, 9, { to: 520, deep: 90, peak: .04, seed: 22 });

/** Soft rain, and single drops in a tin gutter. */
export function rain(rate) {
  const out = bed(rate, 11, { to: 2600, deep: 420, peak: .035, seed: 24 });
  const drops = buffer(rate, 11);
  const chance = noiseFrom(77);
  for (let at = .2; at < 10.6; at += .12 + .34 * Math.abs(chance())) {
    const hz = 1150 + 900 * Math.abs(chance());
    tone(drops, rate, { at, hz, decay: .012, level: .3 + .7 * Math.abs(chance()), attack: .002 });
    tone(drops, rate, { at, hz: hz * .41, decay: .03, level: .35, attack: .002 });
  }
  finish(drops, rate, .028);
  return out.map((value, i) => value + drops[i]);
}

/** A pendulum: tick and tock, a second each. */
export function clock(rate) {
  const out = buffer(rate, 2);
  [[.02, 1450, 31], [1.02, 1150, 32]].forEach(([at, hz, seed]) => {
    tone(out, rate, { at, hz, decay: .006, level: .5, attack: .001 });
    tone(out, rate, { at, hz: hz * .23, decay: .012, level: .6, attack: .001 });
    hiss(out, rate, { at, from: 900, to: 3000, decay: .003, level: .3, seed });
  });
  return finish(out, rate, .035);
}

/** A few crickets far off, mostly silence. */
export function crickets(rate) {
  const out = buffer(rate, 13);
  for (const [at, hz, level] of [[.8, 4100, 1], [3.9, 3700, .6], [4.6, 3700, .5], [8.3, 4350, .7], [11.2, 4100, .8]]) {
    for (let pulse = 0; pulse < 5; pulse += 1) tone(out, rate, { at: at + pulse * .045, hz, decay: .007, level, attack: .006 });
  }
  return finish(out, rate, .016);
}
