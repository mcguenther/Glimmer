import { describe, expect, it } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { decodeRun } from '../../src/engine/saveCode.js';
import { releasedStory } from '../../tools/playtest-p1/adventurePlugin.js';
import { factsOf, objectiveOf, storyTalkOf } from '../../tools/playtest-p1/objective.js';
import words from '../../tools/playtest-p1/saveWords.json' with { type: 'json' };
import { checkpoint, finishBeat, restore, snapshot } from '../../tools/playtest-p1/runs.js';
import earlierEndings from './earlierEndings.json' with { type: 'json' };

const { fixture } = loadFixture();
const { garden, transfer, circuit, lowerDeck: { events, beats } } = fixture;
const resume = store => restore(fixture, 'rev', snapshot(store, 'rev', 'de')).store;
const carried = store => store.state.save.inventory.map(({ id }) => id);
const heard = (store, id) => store.state.save.story.heard.includes(id);
const objective = store => objectiveOf(fixture, store.state);

/** Hear a beat with a reload before every line. */
function hear(store, id) {
  for (const line of events[id].lines.keys()) {
    store = resume(store);
    expect(store.state.save.story.playing).toEqual({ id, line });
    expect(store.state.save.location).toBe(events[id].room);
    expect(store.advanceBeat(id, line)).toBe(true);
  }
  return store;
}

const [light] = fixture.rooms[transfer.room].laterSearches;
const findAll = (store, room, items = store.rooms[room].items) => {
  for (const { id } of items) { expect(store.markFound(room, { id }), id).toBe(true); finishBeat(store); }
};
/** Everything in the garden up to the loan of the bloom. */
function borrowBloom(store) {
  store.visit(garden.room);
  finishBeat(store);
  findAll(store, garden.room);
  store.useInteraction(garden.room, { id: garden.interaction }, garden.needs);
  finishBeat(store);
  store.leave();
}

describe('what the player already carries', () => {
  const [corner, mount] = ['observation-deck.inspect-dark-corner', 'workshop.inspect-empty-mount'];
  const look = (store, room, spot) => { store.inspect(room, spot); return store.state.save.story.playing?.id; };
  const visit = (store, room) => { store.visit(room); finishBeat(store); };

  it('sends nobody for a light or a prism that is in the case, and says it only once', () => {
    let store = checkpoint(fixture, 'upper');
    visit(store, transfer.room);
    findAll(store, transfer.room);
    expect(look(store, transfer.room, transfer.interaction)).toBe(corner);
    finishBeat(store);
    store.leave();
    borrowBloom(store);
    visit(store, transfer.room);
    expect(look(store, transfer.room, transfer.interaction)).toBeUndefined();

    store = checkpoint(fixture, 'workshop');
    visit(store, circuit.room);
    expect(look(store, circuit.room, circuit.interaction)).toBe(`${mount}-with-prism`);
    store = hear(store, `${mount}-with-prism`);
    expect(look(store, circuit.room, circuit.interaction)).toBeUndefined();

    store = checkpoint(fixture, 'upper');
    visit(store, circuit.room);
    expect(look(store, circuit.room, circuit.interaction)).toBe(mount);
  });
});

describe('Pip’s list of suspects', () => {
  const [visit, find] = ['workshop.first-visit', 'observation-deck.find-prism'];
  const [flick, goat] = ['stillgrund.workshop.pip-list-start', 'stillgrund.deck.pip-suspect-goat'];
  const workshop = (store) => { store.visit(circuit.room); store = hear(store, store.state.save.story.playing.id); store.leave(); return store; };
  function prism(store) {
    borrowBloom(store);
    store.visit(transfer.room);
    finishBeat(store);
    findAll(store, transfer.room);
    store.useInteraction(transfer.room, { id: transfer.interaction }, transfer.needs);
    finishBeat(store);
    for (const { id } of light.items) store.markFound(transfer.room, { id });
    expect(carried(store)).not.toContain(transfer.target);
    // Reloads in front of every line, also before Pip has handed over the prism.
    store = hear(store, store.state.save.story.playing.id);
    store.leave();
    return store;
  }

  it('begins in the workshop or with the prism, and counts on from there after a reload', () => {
    let store = resume(prism(workshop(checkpoint(fixture, 'upper'))));
    expect([visit, `${find}-with-list`].every(id => heard(store, id))).toBe(true);
    expect(events[visit].lines).toContain(flick);
    expect(events[`${find}-with-list`].lines).toContain(goat);

    store = resume(workshop(prism(checkpoint(fixture, 'upper'))));
    expect([find, `${visit}-with-list`].every(id => heard(store, id))).toBe(true);
    expect([visit, `${find}-with-list`].some(id => heard(store, id))).toBe(false);
  });
});

describe('the task when the workshop comes first', () => {
  it('names the empty mount, then the prism, and light once the dark corner is known', () => {
    const store = checkpoint(fixture, 'upper');
    const at = (room, task) => { store.visit(room); finishBeat(store); expect(objective(store), room).toBe(task); };
    expect(objective(store)).toBe('seekLight');
    at(circuit.room, 'clearBench');
    for (const { id } of store.rooms[circuit.room].items) { store.markFound(circuit.room, { id }); finishBeat(store); }
    expect(objective(store)).toBe('emptyMount');
    store.inspect(circuit.room, circuit.interaction);
    finishBeat(store);
    expect(objective(store)).toBe('seekPrism');
    store.leave();
    expect(objective(store)).toBe('seekPrism');
    at(transfer.room, 'tidyDeck');
    findAll(store, transfer.room);
    expect(objective(store)).toBe('dark');
    store.inspect(transfer.room, transfer.interaction);
    finishBeat(store);
    store.leave();
    expect(objective(store)).toBe('seekLight');
    at(garden.room, 'garden');
    findAll(store, garden.room);
    expect(objective(store)).toBe('water');
    store.useInteraction(garden.room, { id: garden.interaction }, garden.needs);
    finishBeat(store);
    store.leave();
    expect(objective(store)).toBe('fetchPrism');
    at(transfer.room, 'light');
  });
});

describe('the garden', () => {
  function enter() {
    const store = checkpoint(fixture, 'upper');
    store.visit(garden.room);
    finishBeat(store);
    return store;
  }

  it('hands over the bloom once, after Ranke has said so, and keeps the can', () => {
    let store = enter();
    const water = () => store.useInteraction(garden.room, { id: garden.interaction }, garden.needs);
    const [can, ...rest] = store.rooms[garden.room].items;
    findAll(store, garden.room, [can]);
    // With the can in the case the bloom still waits for the rest of the list.
    expect(water()).toBe(false);
    findAll(store, garden.room, rest);
    store = resume(store);
    expect(carried(store)).toEqual(expect.arrayContaining([garden.needs]));
    expect(water()).toBe(true);
    expect(carried(store)).not.toContain(transfer.needs);
    expect(store.leave()).toBe(false);
    store = hear(store, beats.water);
    expect(carried(store).filter(id => id === transfer.needs)).toHaveLength(1);
    expect(carried(store)).toContain(garden.needs);
    store.leave();
    store.visit(garden.room);
    hear(store, 'arboretum.return-after-loan');
  });

  it('thanks for the tidying, too, when the can is found last', () => {
    let store = enter();
    for (const { id } of [...store.rooms[garden.room].items].reverse()) expect(store.markFound(garden.room, { id })).toBe(true);
    store = hear(store, 'arboretum.can-found');
    store = hear(store, 'arboretum.search-complete');
    expect(objective(store)).toBe('water');
  });

  it('never collects the things of the next chapter', () => {
    const collectable = Object.values(fixture.rooms).flatMap(({ items, handoverItem, laterSearches = [] }) =>
      [...items, handoverItem, ...laterSearches.flatMap(search => search.items)]).filter(Boolean).map(({ id }) => id);
    for (const id of ['garden-gnome', 'blueprint-roll', 'thank-you-letter']) expect(collectable).not.toContain(id);
  });
});

describe('the Observation Deck', () => {
  const lamp = store => store.useInteraction(transfer.room, { id: transfer.interaction }, transfer.needs);

  it('is tidied before the light, and everything in the light is found before the prism goes into the case', () => {
    let store = checkpoint(fixture, 'upper');
    borrowBloom(store);
    store.visit(transfer.room);
    finishBeat(store);
    const { items } = store.rooms[transfer.room];
    expect([items.length, light.items.length]).toEqual([9, 3]);
    findAll(store, transfer.room, items.slice(0, 4));
    // The ship asks for patience once as a scene. The things in the dark cannot be taken yet.
    store.inspect(transfer.room, transfer.interaction);
    store = hear(store, 'observation-deck.inspect-untidy-corner');
    store.inspect(transfer.room, transfer.interaction);
    expect(store.state.save.story.playing).toBeNull();
    expect(lamp(store)).toBe(false);
    for (const { id } of light.items) expect(store.markFound(transfer.room, { id }), id).toBe(false);
    // Leaving in the middle keeps every find.
    store.leave();
    store = resume(store);
    store.visit(transfer.room);
    for (const { id } of items.slice(4)) expect(store.markFound(transfer.room, { id })).toBe(true);
    store = hear(store, 'observation-deck.tidied');
    expect(objective(store)).toBe('light');
    expect(lamp(store)).toBe(true);
    store = hear(store, 'observation-deck.place-bloom');
    // The prism first: it stays in the picture's list until the marble and the glasses are found, too.
    for (const { id } of [...light.items].reverse()) {
      expect(objective(store)).toBe('prism');
      expect(store.markFound(transfer.room, { id })).toBe(true);
      expect(carried(store)).not.toContain(transfer.target);
      store = resume(store);
    }
    expect(store.leave()).toBe(false);
    store = hear(store, 'observation-deck.find-prism');
    expect(carried(store).filter(id => id === transfer.target)).toHaveLength(1);
    expect(objective(store)).toBe('transferDone');
  });

  it('puts nothing from the floor of the Workshop into the case', () => {
    const store = checkpoint(fixture, 'workshop');
    store.visit(circuit.room);
    finishBeat(store);
    const before = carried(store);
    findAll(store, circuit.room);
    expect(store.found(circuit.room)).toContain('door-shim');
    expect(carried(store)).toEqual(before);
  });
});

describe('the ending', () => {
  const deck = transfer.room;
  const look = store => store.inspect(circuit.room, circuit.interaction);
  const wind = store => store.combine(...fixture.winding);
  const talk = store => storyTalkOf(fixture, factsOf(fixture, store.state))?.id;
  /** The player follows the ship to the deck and reads its drafts. */
  function caught(store = checkpoint(fixture, 'deck')) {
    store.visit(deck);
    return hear(store, beats.caught);
  }

  it('leads from the excuse to the drafts, the confession, the beetle and a press on the deck', () => {
    let store = checkpoint(fixture, 'send');
    expect(objective(store)).toBe('askShip');
    expect(wind(store)).toBe(false);
    look(store);
    store = hear(store, beats.dodge);
    expect(objective(store)).toBe('visitDeck');
    expect(talk(store)).toBeUndefined();
    look(store);
    expect(store.state.save.story.playing).toBeNull();
    store.leave();

    store = caught(store);
    expect(objective(store)).toBe('drafts');
    // Nobody confesses before the player has read the drafts and named the ship. Until then they can be read again.
    expect(store.playBeat(beats.confession)).toBe(false);
    for (let time = 0; time < 2; time++) {
      store.inspect(deck, 'drafts');
      store = resume(store);
      expect(store.state.save.story.playing).toBeNull();
      expect(talk(store)).toBe('observation-deck.drafts-talk');
      store.leave();
      store.visit(deck);
    }
    expect(store.playBeat(beats.confession)).toBe(true);
    store = hear(store, beats.confession);
    expect(objective(store)).toBe('wind');
    expect(store.send()).toBe(false);
    // Waiting is fine: leave, come back, and nothing is repeated.
    store.leave();
    store = resume(store);
    expect(objective(store)).toBe('wind');
    expect(wind(store)).toBe(false); // The ship is on the deck.
    store.visit(circuit.room);
    expect(wind(store)).toBe(false);
    store.leave();
    store.visit(deck);
    expect(store.state.save.story.playing).toBeNull();
    expect(talk(store)).toBe('observation-deck.ready-to-send-talk');
    const before = carried(store);
    expect(store.combine(...[...fixture.winding].reverse())).toBe(true);
    expect(store.send()).toBe(false);
    store = hear(store, beats.wind);
    expect(wind(store)).toBe(false);
    expect(carried(store)).toEqual(before);
    expect(objective(store)).toBe('send');
    expect(talk(store)).toBeUndefined();
    expect(heard(store, beats.send)).toBe(false);
    store.leave();
    expect(store.send()).toBe(false);
    store.visit(deck);
    expect(store.send()).toBe(true);
  });

  /** Everything up to the reply from Stillgrund. */
  function answered() {
    let store = caught();
    store.inspect(deck, 'drafts');
    store.playBeat(beats.confession);
    finishBeat(store);
    wind(store);
    finishBeat(store);
    store.send();
    for (const id of [beats.send, beats.reply]) store = hear(store, id);
    return resume(store);
  }

  it('waits for what the player says about the reply, then completes once', () => {
    let store = answered();
    expect(talk(store)).toBe('observation-deck.reply-talk');
    // Leaving instead of answering costs nothing.
    store.leave();
    store = resume(store);
    store.visit(deck);
    expect(talk(store)).toBe('observation-deck.reply-talk');
    expect(store.playBeat(beats.farewell)).toBe(true);
    store = resume(hear(store, beats.farewell));
    expect(store.state.save.location).toBe(deck);
    expect(objective(store)).toBe('finished');
    expect(talk(store)).toBeUndefined();
    expect(store.send()).toBe(false);
    const before = store.state.save;
    // The reply alone can be heard again, across a reload.
    expect(store.playBeat(beats.reply, true)).toBe(true);
    store = resume(hear(store, beats.reply));
    expect(store.state.save).toEqual(before);
    expect(talk(store)).toBeUndefined();
    // Every room stays open.
    store.leave();
    expect(store.visit(circuit.room)).toBe(true);
    expect(store.playBeat(beats.reply, true)).toBe(false);
  });

  it('rejects a saved confession, beetle or reply that nobody gave', () => {
    const raw = JSON.parse(snapshot(caught(), 'rev', 'de'));
    for (const change of [
      story => { story.heard.push(beats.confession); },
      story => { story.heard.push(beats.wind); },
      story => { story.heard.push(beats.send); },
      story => { story.heard.push(beats.reply); },
      story => { story.playing = { id: beats.farewell, line: 0 }; },
    ]) {
      const data = structuredClone(raw);
      change(data.save.story);
      expect(() => restore(fixture, 'rev', JSON.stringify(data))).toThrow();
    }
  });
});

/** Saves written by that version itself, one for every line and stop of its ending, as save codes. */
describe.each(Object.entries(earlierEndings))('runs saved by %s, when the ship confessed in the Workshop', (_, saves) => {
  const { fixture: released, revision } = releasedStory(loadFixture());
  const open = async name => restore(released, revision, JSON.stringify(await decodeRun(saves[name], words))).store;
  /** Play on to the end, whatever comes next. */
  function finish(store) {
    const { heard } = store.state.save.story;
    finishBeat(store);
    if (store.state.save.location !== transfer.room) {
      if (store.state.save.location) store.leave();
      if (!heard.includes(beats.dodge)) {
        store.visit(circuit.room);
        store.inspect(circuit.room, circuit.interaction);
        finishBeat(store);
        store.leave();
      }
      store.visit(transfer.room);
      finishBeat(store);
    }
    store.inspect(transfer.room, 'drafts');
    for (const start of [() => store.playBeat(beats.confession), () => store.combine(...fixture.winding), () => store.send(), () => store.playBeat(beats.farewell)]) {
      start();
      finishBeat(store);
    }
    return objective(store);
  }

  it.each(Object.keys(saves))('%s', async (name) => {
    const store = await open(name);
    const { save } = store.state;
    const { story } = save;
    // Continuing changes a save once; afterwards it is one of this version.
    expect(resume(store).state.save).toEqual(save);
    const expected = {
      before: 'askShip', confessed: 'wind', ready: 'send', finished: 'finished', 'again:': 'finished',
      'workshop.before-sending': Number(name.split(' ')[1]) < 3 ? 'visitDeck' : 'wind', 'workshop.wind-beetle': 'wind',
      'workshop.send': 'sending', 'act1.ending.reply': 'sending', 'act1.ending.farewell': 'finished',
    }[name.split(/,| /)[0]];
    if (name.startsWith('act1.ending.reply') && story.playing.id === beats.farewell) expect(Number(name.at(-1))).toBeGreaterThan(3);
    else if (story.playing?.id === beats.dodge) expect(story.playing.line).toBe(0);
    else expect(objective(store)).toBe(expected);
    if (story.heard.includes(beats.farewell)) expect(story.playing).toBeNull();
    // Whoever knew the ship's reason goes on where the ending plays now.
    expect(story.heard.includes(beats.confession)).toBe(!['before', 'workshop.before-sending 1', 'workshop.before-sending 2'].includes(name));
    if (story.playing && story.playing.id !== beats.dodge) expect(save.location).toBe(transfer.room);
    expect(finish(store)).toBe('finished');
  });
});

/**
 * Random runs over the whole ship: whatever fits is tried, in any order, with a reload after every action. The lens
 * needs the monocle from the second Cabinet search, so the sender is never ready before the sound. A run takes some
 * seconds on a busy machine.
 */
describe('any order', () => {
  const { goal, echo, tuning, recipe, lowerDeck: { lift } } = fixture;
  function random(seed) {
    return () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
  }
  function actions(store) {
    const { save } = store.state;
    const { location } = save;
    if (save.story.playing) return [() => finishBeat(store)];
    const list = [() => store.takeLift(), () => store.leave(), () => store.search(), () => store.combine(...recipe.inputs), () => store.combine(...fixture.winding)];
    if (!location) {
      for (const id of Object.keys(fixture.rooms)) list.push(() => Boolean(fixture.rooms[id].requires) === store.state.upper && store.visit(id));
      if (!store.state.upper) for (const { id, needs } of lift.fixtures) list.push(() => store.useFixture(id, needs));
      return list;
    }
    const room = store.rooms[location];
    for (const { id } of [...room.items, ...(room.laterSearches ?? []).flatMap(({ items }) => items)]) list.push(() => store.markFound(location, { id }));
    for (const { id, needs } of room.interactions) {
      list.push(() => { store.inspect(location, id); return true; }, () => store.useInteraction(location, { id }, needs));
    }
    if (location === goal.room) list.push(() => store.tune('change', tuning.target) && store.acknowledgeTuning());
    if (location === echo.room) list.push(() => store.playBeat(beats.lend));
    if (location === circuit.room) list.push(() => store.wire('assist'));
    if (location === transfer.room) {
      list.push(() => { store.inspect(location, 'drafts'); return true; }, () => store.playBeat(beats.confession), () => store.send(), () => store.playBeat(beats.farewell));
    }
    return list;
  }

  it.each([1, 2, 3, 4, 5, 6])('ends with the farewell (%i)', (seed) => {
    const next = random(seed * 7919);
    let store = checkpoint(fixture, 'start');
    for (let step = 0; step < 6000 && !heard(store, beats.farewell); step++) {
      const list = actions(store);
      if (list[Math.floor(next() * list.length)]() === false) continue;
      store = resume(store);
      const { circuit: wired, puzzle } = store.state.save;
      if (wired?.result) expect(puzzle?.result).toBeTruthy();
    }
    expect(heard(store, beats.farewell)).toBe(true);
    expect(objective(store)).toBe('finished');
  }, 20_000);
});
