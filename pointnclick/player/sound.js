/**
 * The speakers. Sound starts with the first gesture, rests while the page is hidden or muted, and stays silent
 * without complaint where the browser has no audio.
 */
import { SURFACES, clock, crickets, rain, roomTone, short, step, wind } from './synth.js';

const KEY = 'pointnclick:muted';
const FADE = 1.2;
const VARIANTS = 4;
const AMBIENCES = { room: [roomTone], evening: [wind, crickets], rain: [rain, wind] };

const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

let context = null;
let master = null;
let muted = typeof window !== 'undefined' && read();
const made = new Map();
let wanted = { name: null, tick: false };
/** What is playing now: `{ name, gain, sources }`, and the clock. */
let air = null;
let ticking = null;

/** Sound is a pleasure, never a reason to fail. */
const quietly = (work) => { try { return work(); } catch { return undefined; } };

function bufferOf(key, make) {
  if (!made.has(key)) {
    const samples = make(context.sampleRate);
    const audio = context.createBuffer(1, samples.length, context.sampleRate);
    audio.getChannelData(0).set(samples);
    made.set(key, audio);
  }
  return made.get(key);
}

function source(buffer, target, { loop = false, rate = 1 } = {}) {
  const node = context.createBufferSource();
  node.buffer = buffer;
  node.loop = loop;
  node.playbackRate.value = rate;
  node.connect(target);
  node.start();
  return node;
}

function gainTo(target, value) {
  const node = context.createGain();
  node.gain.value = value;
  node.connect(target);
  return node;
}

function fade(node, value, seconds = FADE) {
  const now = context.currentTime;
  node.gain.cancelScheduledValues(now);
  node.gain.setValueAtTime(node.gain.value, now);
  node.gain.linearRampToValueAtTime(value, now + seconds);
}

function once(buffer, { gain = 1, pan = 0, rate = 1 } = {}) {
  let target = master;
  if (pan && context.createStereoPanner) {
    target = context.createStereoPanner();
    target.pan.value = pan;
    target.connect(master);
  }
  source(buffer, gainTo(target, gain), { rate });
}

/** Slow swells, computed by the audio thread. */
function swell(param, hz, depth) {
  const lfo = context.createOscillator();
  const amount = context.createGain();
  lfo.frequency.value = hz;
  amount.gain.value = depth;
  lfo.connect(amount).connect(param);
  lfo.start();
  return lfo;
}

function settle() {
  if (!context) return;
  if (wanted.name !== (air?.name ?? null)) {
    if (air) {
      const { gain, sources } = air;
      fade(gain, 0);
      for (const node of sources) node.stop(context.currentTime + FADE);
      air = null;
    }
    if (AMBIENCES[wanted.name]) {
      const gain = gainTo(master, 0);
      const sources = AMBIENCES[wanted.name].map((make) => {
        if (make !== wind) return source(bufferOf(make.name, make), gain, { loop: true });
        const breeze = gainTo(gain, .7);
        const loop = source(bufferOf(make.name, make), breeze, { loop: true });
        const lfo = swell(breeze.gain, .09, .3);
        loop.onended = () => lfo.stop();
        return loop;
      });
      fade(gain, 1);
      air = { name: wanted.name, gain, sources };
    }
  }
  if (wanted.tick && !ticking) {
    const gain = gainTo(master, 0);
    ticking = { gain, node: source(bufferOf('clock', clock), gain, { loop: true }) };
    fade(gain, 1, .3);
  } else if (!wanted.tick && ticking) {
    fade(ticking.gain, 0, .3);
    ticking.node.stop(context.currentTime + .3);
    ticking = null;
  }
}

/** Runs the context only while there is something to hear and somebody to hear it. */
function power() {
  if (!context) return;
  const on = !muted && !document.hidden;
  const change = on ? context.state !== 'running' && context.resume() : context.state === 'running' && context.suspend();
  change?.catch?.(() => {});
}

/** Browsers allow audio only from a gesture; a later one also wakes a context that the system has put to sleep. */
function unlock() {
  if (muted) return;
  quietly(() => {
    if (!context) {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return;
      context = new Context({ latencyHint: 'interactive' });
      master = gainTo(context.destination, 1);
      settle();
    }
    power();
  });
}

if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, unlock, true);
  document.addEventListener('visibilitychange', () => quietly(power));
}

const audible = () => context && !muted && context.state === 'running';

export const sound = {
  /** One of the names in `synth.js`, such as `take`, `door` or `knock`. */
  play(name) {
    if (audible()) quietly(() => once(bufferOf(name, (rate) => short(rate, name))));
  },
  /** One footfall on `wood`, `stone` or `grass`; `pan` from -1 (left) to 1, `size` is the figure's scale. */
  footstep(surface, { size = 1, pan = 0, running = false } = {}) {
    if (!audible() || !SURFACES.includes(surface)) return;
    quietly(() => {
      const seed = 1 + Math.floor(Math.random() * VARIANTS);
      once(bufferOf(`${surface}-${seed}`, (rate) => step(rate, surface, seed)), {
        gain: (.3 + .5 * Math.min(1, size)) * (running ? 1.25 : .85) * (.85 + .3 * Math.random()),
        pan: Math.max(-1, Math.min(1, pan)),
        rate: (running ? 1.06 : 1) * (.93 + .14 * Math.random()),
      });
    });
  },
  /** The sound of the place (`room`, `evening`, `rain` or nothing) and whether a clock ticks in it. */
  ambience(name, { tick = false } = {}) {
    wanted = { name: name ?? null, tick };
    quietly(settle);
  },
  get muted() { return muted; },
  setMuted(value) {
    muted = value;
    quietly(() => localStorage.setItem(KEY, value ? '1' : '0'));
    // The press that unmutes is itself the gesture that may start the audio.
    if (!value) unlock();
    else quietly(power);
  },
};
