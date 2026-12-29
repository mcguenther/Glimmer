import { checkNames } from './names.js';

const LANGUAGES = ['de', 'en'];
const VERBS = ['use', 'talk', 'look'];
const FACINGS = ['left', 'right', 'toward', 'away'];
/** What `player/sound.js` can play. */
const SOUNDS = ['take', 'open', 'repair', 'refuse', 'reply', 'door'];

/** What each stage direction accepts. */
const DIRECTIONS = {
  walk: (to) => Array.isArray(to) && to.length === 2 && to.every(Number.isFinite),
  turn: (facing) => FACINGS.includes(facing),
  wait: (ms) => Number.isFinite(ms) && ms > 0,
  then: (value) => value === true,
  sound: (name) => SOUNDS.includes(name),
};

/** Names in the conditions of a scene that the story does not know. They would hide something without a word. */
function unknownIn({ pieces = [], hotspots = [], exits = [], effects = {}, tick }, { items, steps, things }) {
  const known = { has: items, lacks: items, done: Object.keys(steps), undone: Object.keys(steps) };
  return [...pieces, ...hotspots, ...exits, ...Object.values(effects).flat(), tick ?? {}].flatMap(({ when = {} }) => Object.entries(when)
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
  const lines = (name, value) => (value?.length ? value.forEach((line) => text(name, line)) : problems.push(`${name}: nothing to say`));

  text('title', texts.title);
  for (const [id, name] of Object.entries(texts.names ?? {})) { text(id, name); text(`${id}, label`, name.label); }
  for (const place of Object.keys(story.places)) {
    if (!scenes[place]) { problems.push(`${place}: no scene`); continue; }
    for (const name of unknownIn(scenes[place], story)) problems.push(`${place}: a condition names "${name}", which the story does not know`);
    text(place, texts.places[place]?.name);
    text(`${place}, action`, texts.places[place]?.action);
    const { hotspots = [], exits = [], entries = {} } = scenes[place];
    const ways = Object.keys(story.places[place].exits ?? {});
    for (const { target } of hotspots) {
      if (!texts.targets[target]) problems.push(`${target}: no texts`);
    }
    for (const to of ways) if (!exits.some((exit) => exit.to === to)) problems.push(`${place}: no exit to ${to} in the scene`);
    for (const { to } of exits) if (!ways.includes(to)) problems.push(`${place}: the story knows no exit to ${to}`);
    for (const to of ways) if (scenes[to] && !scenes[to].entries?.[place]) problems.push(`${to}: no entry from ${place}`);
    for (const [id, step] of Object.entries(story.steps)) {
      const target = VERBS.map((verb) => step.do[verb]).find(Boolean);
      if (![step.at ?? place].flat().includes(place) || story.items.includes(target)) continue;
      if (!hotspots.some((hotspot) => hotspot.target === target)) problems.push(`${id}: ${place} has no hotspot for ${target}`);
    }
  }
  for (const [target, { name, action, refuse }] of Object.entries(texts.targets)) {
    text(target, name);
    text(`${target}, action`, action);
    if (refuse) lines(target, refuse);
  }
  // Only the view of the logic shows these.
  for (const [thing, states] of Object.entries(story.things)) {
    for (const state of states) text(`${thing}, ${state}`, texts.things[thing]?.states[state]);
  }
  for (const item of story.items) {
    text(item, texts.items[item]?.name);
    lines(`${item}, look`, texts.items[item]?.look);
  }
  for (const [id, step] of Object.entries(story.steps)) {
    lines(id, texts.steps[id]?.lines);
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
