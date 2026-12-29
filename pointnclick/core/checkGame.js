const LANGUAGES = ['de', 'en'];
const VERBS = ['use', 'talk', 'look'];

/**
 * Whether story, texts and scenes fit together, as a list of sentences. `scenes` maps a place to its scene. Each part
 * has its own check (`checkStory`, `checkScene`); this one finds what is missing between them.
 */
export function checkGame({ story, texts, scenes }) {
  const problems = [];
  const text = (name, value) => {
    for (const language of LANGUAGES) if (!value?.[language]?.trim()) problems.push(`${name}: no text in "${language}"`);
  };
  const lines = (name, value) => (value?.length ? value.forEach((line) => text(name, line)) : problems.push(`${name}: nothing to say`));

  for (const place of Object.keys(story.places)) {
    if (!scenes[place]) { problems.push(`${place}: no scene`); continue; }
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
  for (const id of Object.keys(story.steps)) lines(id, texts.steps[id]?.lines);
  for (const id of Object.keys(texts.steps)) if (!story.steps[id]) problems.push(`${id}: text for a step that does not exist`);
  return problems;
}
