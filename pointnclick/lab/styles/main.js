/** Style comparison: one bedroom in many manners, a child who walks in all of them, light by code. Not part of the game. */
import { createWalkArea, insideShape } from '../../core/walkArea.js';
import { loadFigures, loadPicture, puppetPose, putDrawing, putPuppet, solesOf, STRIDE } from './figure.js';
import { createLight } from './light.js';
import { ROOMS } from './rooms.js';

const [W, H] = [1672, 941];
/** The flat canvas of the figure in units (Mika is 420 tall), `low` below the feet, drawn at `dense` pixels for each. */
const FLAT = { wide: 460, tall: 500, low: 30, dense: 1.5 };
/** Where the fist of drawings 4 and 5 is, from the feet. */
const FIST = { 'cord-4': [-109, -328], 'cord-5': [-123, -278] };
const SPEED = 205;
/** The whole movement at the lamp: drawing, milliseconds, and what happens to the lamp. */
const PULL = [['cord-3', 170], ['cord-4', 130], ['cord-5', 620, 'on'], ['cord-4', 130], ['cord-5', 700, 'off'], ['cord-6', 620], ['cord-7', 800]];
const FILM = [['cord-1', 1300], ['cord-2', 170], ...PULL, ['cord-7', 700, 'man'], ['stand-4', 230], ['stand-4b', 230], ['stand-4', 230], ['stand-4b', 230], ['stand-4', 500]];
const WAVE = [['stand-4', 210], ['stand-4b', 210], ['stand-4', 210], ['stand-4b', 210], ['stand-4', 210], ['stand-4b', 210], ['stand-4', 420], ['stand-5', 900], ['stand-6', 1100]];
const LEAVE = [['stand-8', 1100], ['stand-6', 900]];
/** What the puppet of the game does instead of a drawing: pose, and whether it turns to the cord. */
const INSTEAD = { 'cord-2': ['squint'], 'cord-3': ['reach', true], 'cord-4': ['pull', true], 'cord-5': ['pull', true], 'cord-6': ['squint'], 'stand-4': ['wave'], 'stand-4b': ['wave-2'], 'stand-5': ['offer'], 'stand-6': ['both'] };
const MAN_WAITS = [['man-1', 2600], ['man-2', 2300], ['man-3', 1500]];
const MAN_GREETS = [['man-4', 520], ['man-5', 1000], ['man-4', 320], ['man-7', 1700]];

const $ = (id) => document.getElementById(id);
const asked = new URLSearchParams(window.location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sheet = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
const flat = sheet(FLAT.wide * FLAT.dense, FLAT.tall * FLAT.dense), pen = flat.getContext('2d');
const picture = $('picture'), air = $('air'), airPen = air.getContext('2d');
picture.width = W * 1.25; picture.height = H * 1.25; air.width = W; air.height = H;
const light = createLight(picture, FLAT);

const state = { room: null, at: [500, 716], path: [], left: false, phase: .3, act: null, then: null, name: 'stand-1', since: 0, man: null, manSince: 0, manAct: null, lamp: 0, lampGoal: 0, drawn: true, byCode: true, person: true };
const tallAt = (y) => { const [[y0, h0], [y1, h1]] = state.room.tall; return h0 + (h1 - h0) * (y - y0) / (y1 - y0); };
const scaleAt = (y) => tallAt(y) / 420;

function prepare(room) {
  room.area = createWalkArea(room.floor);
  const pull = room.pull[1];
  const [[y0, h0], [y1, h1]] = room.tall;
  room.pull = [room.cord[0] + 123 * (h0 + (h1 - h0) * (pull - y0) / (y1 - y0)) / 420, pull];
  const map = sheet(518, 335), context = map.getContext('2d');
  context.scale(.25, .25); context.translate(400, 0);
  context.fillStyle = '#000'; context.fillRect(-400, 0, 2100, 1400);
  context.fillStyle = context.strokeStyle = '#fff'; context.beginPath(); room.lit.forEach((p) => context.lineTo(...p)); context.closePath(); context.fill();
  context.globalAlpha = .4; context.lineWidth = 8; context.stroke();
  room.litMap = light.keep(map);
  const points = room.glass.flat();
  const [left, top] = [0, 1].map((i) => Math.min(...points.map((p) => p[i])) - 2);
  const [right, bottom] = [0, 1].map((i) => Math.max(...points.map((p) => p[i])) + 2);
  room.pane = [left, top, right, bottom];
  room.window = sheet(right - left, bottom - top); room.mask = sheet(right - left, bottom - top);
  const cut = room.mask.getContext('2d');
  cut.translate(-left, -top);
  for (const shape of room.glass) { cut.beginPath(); shape.forEach((p) => cut.lineTo(...p)); cut.fill(); }
  cut.globalCompositeOperation = 'destination-out';
  for (const [x0, ya, x1, yb, width] of room.bars) { cut.lineWidth = width; cut.beginPath(); cut.moveTo(x0, ya); cut.lineTo(x1, yb); cut.stroke(); }
}

async function enter(id, film = false) {
  const room = ROOMS.find((one) => one.id === id) ?? ROOMS[0];
  const old = state.room;
  if (!room.texture) { room.texture = light.keep(await loadPicture(room.picture)); prepare(room); }
  // The figure stays where it is as far as the new floor allows.
  state.room = room;
  state.path = [];
  if (film || !old) { state.at = [...room.pull]; play(film ? FILM : null); } else { state.at = room.area.nearest(state.act ? room.pull : state.at); if (state.act) play(null); }
  for (const button of $('rooms').children) button.setAttribute('aria-pressed', button.dataset.id === room.id);
  $('about').innerHTML = `<b>${room.name} · ${room.title}.</b> ${room.made}`;
  history.replaceState(null, '', `#${room.id}`);
}

function play(act) {
  state.act = act ? { steps: act, i: -1, until: 0 } : null;
  if (act === FILM) { state.left = false; state.man = null; state.manAct = null; state.lampGoal = 0; }
}
function show(name, now) { if (state.name !== name) { state.name = name; state.since = now; } }
function goTo(point, then = null) { state.act = null; state.path = state.room.area.findPath(state.at, point); state.then = then; if (!state.path.length && then) { then(); state.then = null; } }
function callMan(act, now) { if (state.person) { if (!state.man) state.manSince = now; state.man ??= { came: now }; state.manAct = act ? { steps: act, i: 0, until: now + act[0][1] } : null; } }

function move(ms, now) {
  const { room } = state;
  if (state.path.length) {
    let left = SPEED * ms / 1000;
    while (left > 0 && state.path.length) {
      const [x, y] = state.at, [tx, ty] = state.path[0], scale = scaleAt(y);
      // A step into the depth covers more floor than it seems.
      const way = Math.hypot(tx - x, (ty - y) * 1.7) / scale, share = Math.min(1, left / Math.max(way, .001));
      state.at = [x + (tx - x) * share, y + (ty - y) * share];
      if (Math.abs(tx - x) > 6) state.left = tx < x;
      state.phase += Math.min(left, way) / STRIDE[state.drawn ? 'drawn' : 'puppet'];
      left -= way;
      if (share === 1) state.path.shift();
    }
    if (!state.path.length) { state.phase = .3; show('stand-1', now); const { then } = state; state.then = null; then?.(); }
  }
  const { act } = state;
  if (act && now >= act.until) {
    act.i += 1;
    if (act.i >= act.steps.length) { state.act = null; show('stand-1', now); } else {
      const [name, lasts, what] = act.steps[act.i];
      show(name, now); act.until = now + lasts;
      if (what === 'on') state.lampGoal = 1;
      if (what === 'off') state.lampGoal = 0;
      if (what === 'man') callMan(MAN_GREETS, now);
    }
  }
  state.lamp += (state.lampGoal - state.lamp) * Math.min(1, ms / 45);
  const { manAct } = state;
  if (manAct && now >= manAct.until) { manAct.i += 1; if (manAct.i >= manAct.steps.length) state.manAct = null; else manAct.until = now + manAct.steps[manAct.i][1]; }
  if (!room) return;
}

/** A drawing arrives with a little squash, as in a cartoon, and breathes while it is held. */
function life(now, since) {
  const t = now - since;
  return calm ? 1 : 1 + .03 * Math.exp(-t / 85) * Math.cos(t / 42) + Math.sin(now / 620) * .0035;
}

function drawFigure(now) {
  const { dense, wide, tall, low } = FLAT;
  const scale = scaleAt(state.at[1]);
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, flat.width, flat.height);
  pen.setTransform(dense, 0, 0, dense, wide / 2 * dense, (tall - low) * dense);
  const walking = state.path.length > 0;
  const fist = FIST[state.name];
  if (fist && !walking) {
    // The cord follows the fist down.
    const [x, y] = [(state.room.cord[0] - state.at[0]) / scale, (state.room.cord[1] - state.at[1]) / scale];
    if (fist[1] > y) { pen.strokeStyle = '#a87430'; pen.lineWidth = 4; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(fist[0], fist[1]); pen.stroke(); }
  }
  if (state.drawn) {
    const mirrored = state.left && (walking || !state.act), name = walking ? `walk-${Math.floor(state.phase * 16) % 16 + 1}` : state.name;
    state.soles = solesOf(name, mirrored);
    if (mirrored) pen.scale(-1, 1);
    if (walking) putDrawing(pen, name);
    else {
      const stretch = life(now, state.since);
      pen.scale(1 / Math.sqrt(stretch), stretch);
      putDrawing(pen, name === 'stand-1' && now % 4300 < 130 ? 'stand-2' : name);
    }
    return;
  }
  state.soles = [-22, 0, 22, 0];
  const [pose, turned] = (!walking && INSTEAD[state.name]) || ['rest'];
  if (state.act ? turned : state.left) pen.scale(-1, 1);
  putPuppet(pen, { phase: state.phase, weight: walking ? 1 : 0, time: now, talking: state.name === 'stand-5' }, puppetPose(pose));
}

const helper = sheet(420, 420), brush = helper.getContext('2d');
const drops = Array.from({ length: 70 }, (_, i) => ({ x: (i * 97.3) % 1, a: (i * .618) % 1, b: (i * .383) % 1, speed: .9 + (i * .271) % .5 }));
function drawWindow(now) {
  const { room } = state, [left, top, right, bottom] = room.pane, context = room.window.getContext('2d');
  context.globalCompositeOperation = 'source-over'; context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, right - left, bottom - top);
  if (state.man && state.person) {
    const steps = state.manAct?.steps;
    let name = steps?.[state.manAct.i][0];
    if (!name) { let t = (now - state.man.came) % MAN_WAITS.reduce((sum, [, ms]) => sum + ms, 0); name = MAN_WAITS.find(([, ms]) => (t -= ms) < 0)[0]; }
    if (name !== state.man.name) { state.man.name = name; state.man.since = now; }
    const [x, y, height] = room.man, size = height / 420, come = Math.min(1, (now - state.man.came) / 520);
    brush.setTransform(1, 0, 0, 1, 0, 0); brush.globalCompositeOperation = 'source-over'; brush.clearRect(0, 0, 420, 420);
    brush.translate(210, 400); brush.scale(size, size);
    // His second hand would need another drawing: he rocks as he waves.
    if (name === 'man-7' && !calm) brush.rotate(Math.sin((now - state.man.since) / 95) * .045);
    const stretch = life(now, state.man.since); brush.scale(1 / Math.sqrt(stretch), stretch);
    putDrawing(brush, name);
    if (state.byCode) {
      brush.setTransform(1, 0, 0, 1, 0, 0);
      const tint = brush.createLinearGradient(90, 0, 330, 0);
      room.glow.forEach((value, i, all) => { if (!i) { tint.addColorStop(.25, `rgb(${all.map((v) => v * 235).join(' ')})`); tint.addColorStop(.75, 'rgb(255 226 160)'); } });
      const copy = drawWindow.copy ??= sheet(420, 420), second = copy.getContext('2d');
      second.globalCompositeOperation = 'copy'; second.drawImage(helper, 0, 0);
      brush.globalCompositeOperation = 'multiply'; brush.fillStyle = tint; brush.fillRect(0, 0, 420, 420);
      brush.globalCompositeOperation = 'destination-in'; brush.drawImage(copy, 0, 0);
    }
    const ease = 1 - (1 - come) ** 3;
    context.globalAlpha = Math.min(1, come * 2);
    context.drawImage(helper, x - 210 - left + (1 - ease) * 90, y - 400 - top - Math.abs(Math.sin(come * Math.PI * 2)) * 8);
    context.globalAlpha = 1;
  }
  if (!calm) {
    context.strokeStyle = 'rgb(214 226 255 / .34)'; context.lineWidth = 1.3; context.beginPath();
    for (const { a, b, speed } of drops) {
      const y = ((b + now / 1000 * speed * 1.5) % 1.15) * (bottom - top) - 20, x = a * (right - left + 90) - y * .12;
      context.moveTo(x, y); context.lineTo(x - 2.4, y + 19 * speed);
    }
    context.stroke();
  }
  context.globalCompositeOperation = 'destination-in'; context.drawImage(room.mask, 0, 0);
}

const motes = Array.from({ length: 60 }, (_, i) => ({ u: (i * .618) % 1, v: (i * .371) % 1, size: .8 + (i * .53) % 1.6, pace: .3 + (i * .29) % .7 }));
function drawAir(now) {
  airPen.clearRect(0, 0, W, H);
  const [a, b, c, d] = state.room.beam;
  for (const { u, v, size, pace } of motes) {
    const s = u + Math.sin(now / 5200 * pace + v * 40) * .06, t = (v + now / 60000 * pace) % 1;
    const x = (a[0] + (b[0] - a[0]) * s) * (1 - t) + (d[0] + (c[0] - d[0]) * s) * t, y = (a[1] + (b[1] - a[1]) * s) * (1 - t) + (d[1] + (c[1] - d[1]) * s) * t;
    // Only inside the room, below the sill of the window.
    if (y < state.room.pane[3] - 20) continue;
    airPen.fillStyle = `rgb(255 214 130 / ${(.35 + .35 * Math.sin(now / 900 * pace + u * 30)).toFixed(2)})`;
    airPen.beginPath(); airPen.arc(x, y, size, 0, 7); airPen.fill();
  }
  if (asked.has('debug')) {
    const line = (points, colour) => { airPen.strokeStyle = colour; airPen.lineWidth = 3; airPen.beginPath(); points.forEach((p) => airPen.lineTo(...p)); airPen.closePath(); airPen.stroke(); };
    line(state.room.floor, '#4f8'); line(state.room.lit, '#fc3'); state.room.glass.forEach((g) => line(g, '#5cf'));
    airPen.fillStyle = '#f5f'; for (const p of [state.room.cord, state.room.pull, state.room.greet, state.room.leave, state.room.lamp, state.room.door]) airPen.fillRect(p[0] - 5, p[1] - 5, 10, 10);
  }
}

let last = 0, held = false;
function loop(now) { requestAnimationFrame(loop); if (state.room && !held) frame(now); }
function frame(now) {
  move(Math.min(60, now - last), now); last = now;
  drawFigure(now); drawWindow(now); drawAir(now);
  const { room } = state;
  light.draw({ room: room.texture, litMap: room.litMap, drawing: flat, window: room.window, pane: room.pane, foot: state.at, scale: scaleAt(state.at[1]), look: room, lampOn: state.lamp, byCode: state.byCode, soles: state.soles });
}

$('stage').addEventListener('pointerdown', (event) => {
  if (!state.room) return;
  const { left, top, width } = picture.getBoundingClientRect(), k = W / width, p = [(event.clientX - left) * k, (event.clientY - top) * k], { room } = state;
  const near = (x, y, dx, dy) => Math.abs(p[0] - x) < dx && Math.abs(p[1] - y) < dy;
  if (near(room.cord[0], room.cord[1] - 60, 45, 110) || near(...room.lamp, 130, 80)) goTo(room.pull, () => play(PULL));
  else if (room.glass.some((shape) => insideShape(shape, p))) goTo(room.greet, () => { state.left = false; play(WAVE); callMan(MAN_GREETS, last); });
  else if (near(...room.door, 110, 170)) goTo(room.leave, () => { state.left = false; play(LEAVE); });
  else goTo(p);
});

function button(parent, text, pressed, press, kind = '') {
  const one = Object.assign(document.createElement('button'), { type: 'button', className: kind, textContent: text });
  if (pressed) one.setAttribute('aria-pressed', pressed());
  one.addEventListener('click', () => { press(); if (pressed) one.setAttribute('aria-pressed', pressed()); });
  parent.append(one);
}
button($('switches'), 'Filmmoment abspielen', null, () => { state.at = [...state.room.pull]; state.path = []; play(FILM); }, 'play');
button($('switches'), 'Gemalte Haltungen', () => state.drawn, () => { state.drawn = !state.drawn; });
button($('switches'), 'Licht per Code', () => state.byCode, () => { state.byCode = !state.byCode; });
button($('switches'), 'Mann am Fenster', () => state.person, () => { state.person = !state.person; if (state.person) callMan(null, last); });
for (const room of ROOMS) {
  const one = Object.assign(document.createElement('button'), { type: 'button', title: room.title });
  one.dataset.id = room.id;
  const image = Object.assign(new Image(), { src: room.picture, alt: '' });
  one.append(image, room.name);
  one.addEventListener('click', () => enter(room.id));
  $('rooms').append(one);
}
window.addEventListener('keydown', ({ key }) => {
  const i = ROOMS.indexOf(state.room), step = { ArrowRight: 1, ArrowLeft: -1 }[key];
  if (step) enter(ROOMS[(i + step + ROOMS.length) % ROOMS.length].id);
});
new ResizeObserver(([{ target }]) => document.documentElement.style.setProperty('--bar', `${target.offsetHeight}px`)).observe($('bar'));

if (!light) $('wait').textContent = 'Dieser Browser kann die Szene nicht zeichnen (WebGL 2 fehlt).';
else loadFigures().then(async () => { await enter(window.location.hash.slice(1), !asked.has('still')); $('wait').remove(); requestAnimationFrame(loop); });
if (asked.has('debug') || asked.has('still')) window.lab = { state, enter, play, PULL, callMan, frame, hold: () => { held = true; return last; } };
