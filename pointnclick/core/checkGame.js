import { checkNames } from './names.js';
import { unwritable } from './handwriting.js';
import { actionsOf } from './story.js';

const LANGUAGES = ['de', 'en'];
const VERBS = ['use', 'talk', 'look'];
const FACINGS = ['left', 'right', 'toward', 'away'];
/** What `player/sound.js` can play. */
const SOUNDS = ['take', 'open', 'repair', 'refuse', 'reply', 'door', 'knock', 'rattle', 'drawer', 'switch', 'squeak', 'stairs'];

/** What each stage direction accepts. */
const DIRECTIONS = {
  walk: (to) => Array.isArray(to) && to.length === 2 && to.every(Number.isFinite),
  turn: (facing) => FACINGS.includes(facing),
  wait: (ms) => Number.isFinite(ms) && ms > 0,
  then: (value) => value === true,
  sound: (name) => SOUNDS.includes(name),
  /** Moves the camera of a close-up; the next cue follows at once. */
  film: ({ at, close = 1, ms }) => Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && close >= 1 && ms > 0,
  /** Shows what in the scene has this name as its condition `moment`, until the next one, a change of place or until the player is free again; `''` ends it. */
  moment: (name) => typeof name === 'string',
  /** Figures take a pose and keep it as long: `{ "mika": "reach" }`, `rest` for none. */
  pose: (poses) => typeof poses === 'object' && Object.values(poses).every((pose) => typeof pose === 'string'),
  /** Skipping this step skips the one that follows by itself, too. */
  on: (value) => value === true,
};

/** Names in the conditions of a scene that the story does not know. They would hide something without a word. */
const unknownIn = ({ pieces = [], hotspots = [], exits = [], signs = [], effects = {}, tick }, story, moments) => unknown(
  [...pieces, ...hotspots, ...exits, ...signs, ...Object.values(effects).flat(), tick ?? {}], { ...story, things: { ...story.things, moment: moments } },
);

function unknown(conditional, { items, steps, things }) {
  const known = { has: items, lacks: items, done: Object.keys(steps), undone: Object.keys(steps), skipped: Object.keys(steps) };
  return conditional.flatMap(({ when = {} }) => Object.entries(when)
    .flatMap(([key, value]) => (known[key] || things[key] ? [value].flat().filter((name) => !(known[key] ?? things[key]).includes(name)) : [key])));
}

/**
 * Whether story, texts, staging and scenes fit together, as a list of sentences. `scenes` maps a place to its scene,
 * `staging` a step to its running order: `"line"` for the next line of its texts, or a stage direction. Each part
 * has its own check (`checkStory`, `checkScene`); this one finds what is missing between them.
 */
export function checkGame({ story, texts, scenes, staging = {} }) {
  const problems = checkNames(texts);
  const text = (name, value) => {
    for (const language of LANGUAGES) if (!value?.[language]?.trim()) problems.push(`${name}: no text in "${language}"`);
  };
  const lines = (name, value) => {
    if (!value?.length) { problems.push(`${name}: nothing to say`); return; }
    for (const line of value) {
      text(name, line);
      if (line.who && !texts.targets[line.who] && !texts.items[line.who]) problems.push(`${name}: nobody is called ${line.who}`);
    }
    for (const wrong of unknown(value, story)) problems.push(`${name}: a condition names "${wrong}", which the story does not know`);
  };

  const moments = Object.values(staging).flat().flatMap((cue) => cue?.moment ?? []);
  text('title', texts.title);
  for (const [id, name] of Object.entries(texts.names ?? {})) { text(id, name); text(`${id}, label`, name.label); }
  for (const place of Object.keys(story.places)) {
    if (!scenes[place]) { problems.push(`${place}: no scene`); continue; }
    for (const name of unknownIn(scenes[place], story, moments)) problems.push(`${place}: a condition names "${name}", which the story does not know`);
    for (const { id, text: words = id, written } of scenes[place].signs ?? []) {
      text(`${place}, sign ${id}`, texts.signs?.[words]);
      const missing = written ? unwritable(LANGUAGES.map((language) => texts.signs?.[words]?.[language] ?? '').join('')) : [];
      if (missing.length) problems.push(`${place}, sign ${id}: nobody can write ${missing.join(', ')}`);
    }
    text(place, texts.places[place]?.name);
    text(`${place}, action`, texts.places[place]?.action);
    const { hotspots = [], exits = [], entries = {} } = scenes[place];
    const ways = Object.keys(story.places[place].exits ?? {});
    for (const { target } of hotspots) {
      if (!texts.targets[target]) problems.push(`${target}: no texts`);
    }
    for (const to of ways) if (!exits.some((exit) => exit.to === to)) problems.push(`${place}: no exit to ${to} in the scene`);
    for (const { to } of exits) if (!ways.includes(to)) problems.push(`${place}: the story knows no exit to ${to}`);
    for (const to of ways) if (scenes[to] && !scenes[to].closeup && !scenes[to].entries?.[place]) problems.push(`${to}: no entry from ${place}`);
  }
  for (const [id, step] of Object.entries(story.steps)) {
    if (step.do.auto) continue;
    const targets = actionsOf(step.do).flatMap((action) => VERBS.map((verb) => action[verb]).filter(Boolean));
    const lacking = [step.at ?? Object.keys(story.places)].flat().filter((place) => scenes[place]
      && !targets.some((target) => story.items.includes(target) || scenes[place].hotspots?.some((hotspot) => hotspot.target === target)));
    // A step that may happen anywhere needs its target somewhere.
    if (step.at === undefined ? lacking.length === Object.keys(story.places).length : lacking.length) {
      problems.push(`${id}: ${step.at === undefined ? 'no place' : lacking.join(', ')} has a hotspot for ${targets.join(' or ')}`);
    }
  }
  for (const [target, { name, action, refuse }] of Object.entries(texts.targets)) {
    text(target, name);
    text(`${target}, action`, action);
    if (refuse) lines(target, refuse);
  }
  for (const name of unknown(Object.values(story.tasks ?? {}), story)) problems.push(`tasks: a condition names "${name}", which the story does not know`);
  for (const [id, { at }] of Object.entries(story.tasks ?? {})) {
    if (at !== undefined && !story.places[at]) problems.push(`task ${id}: there is no place ${at}`);
    text(`task ${id}`, texts.tasks?.[id]?.name);
    text(`task ${id}, hint`, texts.tasks?.[id]?.hint);
    if (texts.tasks?.[id]?.more) lines(`task ${id}, more`, texts.tasks[id].more);
  }
  for (const place of Object.keys(story.map?.places ?? {})) if (!story.places[place]) problems.push(`map: there is no place ${place}`);
  // Only the view of the logic shows these.
  for (const [thing, states] of Object.entries(story.things)) {
    for (const state of states) text(`${thing}, ${state}`, texts.things[thing]?.states[state]);
  }
  for (const item of story.items) {
    text(item, texts.items[item]?.name);
    lines(`${item}, look`, texts.items[item]?.look);
  }
  for (const [id, step] of Object.entries(story.steps)) {
    // Something may happen without a word, if there is anything to see.
    if (texts.steps[id]?.lines?.length || !step.do.auto || !staging[id]) lines(id, texts.steps[id]?.lines);
    if (step.do.say !== undefined) text(`${id}, reply`, texts.steps[id]?.reply);
  }
  if (Object.values(story.steps).some((step) => step.do.say !== undefined)) text('goodbye', texts.general.goodbye);
  for (const [id, cues] of Object.entries(staging)) {
    if (!story.steps[id]) { problems.push(`${id}: staging for a step that does not exist`); continue; }
    if (!Array.isArray(cues)) { problems.push(`${id}: staging must be a list`); continue; }
    for (const cue of cues) {
      const [key, ...more] = Object.keys(cue ?? {});
      if (cue !== 'line' && (more.length || !DIRECTIONS[key]?.(cue[key]))) problems.push(`${id}: unknown stage direction ${JSON.stringify(cue)}`);
    }
    const staged = cues.filter((cue) => cue === 'line').length;
    const written = texts.steps[id]?.lines?.length ?? 0;
    if (staged !== written) problems.push(`${id}: staging has ${staged} lines, the texts have ${written}`);
    if (cues.filter((cue) => cue?.then).length > 1) problems.push(`${id}: the effect can only happen once`);
  }
  for (const id of Object.keys(texts.steps)) if (!story.steps[id]) problems.push(`${id}: text for a step that does not exist`);
  return problems;
}
