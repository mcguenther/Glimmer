import { describe, expect, it } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { checkpoint, exampleRun, finishBeat, restore, snapshot } from '../../tools/playtest-p1/runs.js';

const { fixture } = loadFixture();
const { goal, echo, lowerDeck, tuning } = fixture;
const [grille, panel] = lowerDeck.lift.fixtures;
const resume = store => restore(fixture, 'rev', snapshot(store, 'rev', 'de')).store;
const carried = store => store.state.save.inventory.map(({ id }) => id);
const { early, lend } = lowerDeck.beats;
const heard = (store, id) => store.state.save.story.heard.includes(id);
const beat = store => store.state.save.story.playing?.id ?? null;

/** Every action is followed by a reload, so each state in between has to survive one. */
class Player {
  constructor() { this.store = checkpoint(fixture, 'start'); }
  hear(...expected) {
    for (const id of expected) {
      expect(beat(this.store)).toBe(id);
      for (const line of lowerDeck.events[id].lines.keys()) {
        this.store = resume(this.store);
        expect(this.store.state.save.story.playing).toEqual({ id, line });
        expect(this.store.advanceBeat(id, line)).toBe(true);
      }
    }
    this.store = resume(this.store);
    expect(beat(this.store)).toBeNull();
  }
  enter(room, ...beats) { expect(this.store.visit(room)).toBe(true); this.hear(...beats); }
  leave() { expect(this.store.leave()).toBe(true); }
  search(room, ...beats) {
    if (!this.store.state.save.searching) expect(this.store.search()).toBe(true);
    for (const item of this.store.rooms[room].items) expect(this.store.markFound(room, item)).toBe(true);
    this.hear(...beats);
  }
  use(spot, item, ...beats) { expect(this.store.useFixture(spot.id, item)).toBe(true); this.hear(...beats); }
}

const parts = {
  borrow(player) {
    player.enter(echo.room, 'cabinet.first-visit');
    // Nobody asks for the fork before the console has shown that it is needed.
    const known = player.store.state.save.story.inspected.includes(goal.interaction);
    player.search(echo.room, known ? 'cabinet.catalogue-complete' : early);
    expect(carried(player.store)).toEqual(known ? [goal.needs, grille.needs] : [grille.needs]);
    player.leave();
  },
  clear(player) {
    player.enter(goal.room, 'core.first-visit');
    player.search(goal.room, 'core.console-cleared');
    player.store.inspect(goal.room, goal.interaction);
    player.store = resume(player.store);
    player.leave();
  },
  tune(player) {
    if (!carried(player.store).includes(goal.needs)) {
      player.enter(echo.room, 'cabinet.return');
      expect(player.store.playBeat(lend)).toBe(true);
      player.hear(lend);
      expect(carried(player.store)).toContain(goal.needs);
      expect(player.store.playBeat(lend)).toBe(false);
      player.leave();
    }
    player.enter(goal.room);
    expect(player.store.useInteraction(goal.room, { id: goal.interaction }, goal.needs)).toBe(true);
    player.hear('core.insert-fork');
    expect(player.store.tune('change', tuning.target)).toBe(true);
    expect(player.store.acknowledgeTuning()).toBe(true);
    player.hear('core.sound-ready');
    player.leave();
  },
  lift(player) {
    const sound = player.store.state.save.announced;
    player.use(grille, grille.needs, 'lift.retrieve-key');
    player.use(panel, panel.needs, sound ? 'lift.unlock-lift-sound-ready' : 'lift.unlock-lift');
  },
};

describe('the lower deck', () => {
  it.each([
    ['borrow', 'clear', 'tune', 'lift'], ['borrow', 'lift', 'clear', 'tune'], ['clear', 'borrow', 'lift', 'tune'], ['clear', 'borrow', 'tune', 'lift'],
  ])('can be finished in the order %s, %s, %s, %s with a reload after every line', (...order) => {
    const player = new Player();
    for (const part of order) parts[part](player);
    expect(carried(player.store)).toEqual([grille.needs]);
    expect(player.store.state.save.consumed.map(({ id }) => id).sort()).toEqual([goal.needs, panel.needs].sort());
    // The echo is optional: the upper deck is open without it.
    expect(player.store.found(echo.room)).not.toContain(echo.item);
    expect(player.store.takeLift()).toBe(true);
    player.hear('upper.arrival');
    expect(player.store.takeLift()).toBe(true);
    player.enter(echo.room, 'cabinet.echo-visit');
    expect(player.store.markFound(echo.room, { id: echo.item })).toBe(true);
    player.hear('cabinet.echo-key');
    player.leave();
    player.enter(echo.room, ...(heard(player.store, 'cabinet.return') ? [] : ['cabinet.return']));
    player.leave();
    player.enter(goal.room, 'core.return-tuned');
    player.leave();
    player.enter(goal.room);
    expect(carried(player.store)).toEqual([grille.needs]);
  });

  it('lends each item once, exactly when its line is over', () => {
    const player = new Player();
    parts.clear(player);
    player.enter(echo.room, 'cabinet.first-visit');
    expect(player.store.search()).toBe(true);
    for (const item of player.store.rooms[echo.room].items) player.store.markFound(echo.room, item);
    const { lines, grants } = lowerDeck.events['cabinet.catalogue-complete'];
    const lent = [];
    for (const [index, line] of lines.entries()) {
      expect(player.store.leave()).toBe(false);
      expect(player.store.advanceBeat('cabinet.catalogue-complete', index)).toBe(true);
      expect(player.store.advanceBeat('cabinet.catalogue-complete', index)).toBe(false);
      lent.push(...grants.filter(({ afterLineId }) => afterLineId === line).map(({ itemId }) => itemId));
      expect(carried(player.store)).toEqual(lent);
      player.store = resume(player.store);
    }
    expect(lent).toEqual([goal.needs, grille.needs]);
    expect(player.store.playBeat('cabinet.catalogue-complete')).toBe(false);
    // Hearing the scene again would not lend a second fork.
    expect(player.store.playBeat('cabinet.catalogue-complete', true)).toBe(true);
    finishBeat(player.store);
    expect(carried(player.store)).toEqual(lent);
  });

  it('lends the fork later only on request, and only once the console has been inspected', () => {
    const player = new Player();
    parts.borrow(player);
    player.enter(echo.room, 'cabinet.return');
    expect(player.store.playBeat(lend)).toBe(false);
    player.leave();
    parts.clear(player);
    expect(player.store.playBeat('cabinet.catalogue-complete')).toBe(false);
    player.enter(echo.room);
    expect(player.store.playBeat(lend)).toBe(true);
    // Leaving in the middle of the line keeps the request open instead of losing the fork.
    player.store = resume(player.store);
    expect(carried(player.store)).toEqual([grille.needs]);
    player.hear(lend);
    expect(carried(player.store).sort()).toEqual([grille.needs, goal.needs].sort());
  });

  it('keeps every item after a wrong use and needs no inspection first', () => {
    const store = checkpoint(fixture, 'lift');
    const before = store.state.save;
    for (const [spot, item] of [[grille.id, goal.needs], [panel.id, grille.needs], [panel.id, goal.needs], [panel.id, panel.needs]]) {
      expect(store.useFixture(spot, item)).toBe(false);
    }
    expect(store.state.save).toBe(before);
    expect(store.takeLift()).toBe(false);
    const player = new Player();
    parts.borrow(player);
    parts.lift(player);
    expect(player.store.takeLift()).toBe(true);
  });

  it('rejects saves with loans, keys or story beats that were not earned', () => {
    const raw = JSON.parse(snapshot(checkpoint(fixture, 'start'), 'rev', 'de'));
    const reject = change => {
      const data = structuredClone(raw);
      change(data);
      expect(() => restore(fixture, 'rev', JSON.stringify(data))).toThrow();
    };
    reject(data => data.save.inventory.push({ room: echo.room, id: grille.needs }));
    reject(data => data.save.inventory.push({ room: lowerDeck.lift.place, id: panel.needs }));
    reject(data => { data.save.used = { [lowerDeck.lift.place]: [panel.id] }; });
    reject(data => { data.upper = true; });
    reject(data => data.save.story.heard.push('cabinet.catalogue-complete'));
    reject(data => data.save.story.heard.push(lend));
    reject(data => { data.save.story.playing = { id: 'lift.unlock-lift', line: 0 }; });
    reject(data => { data.save.inventory.push({ room: echo.room, id: 'monocle' }); });
  });

  it('offers the monocle only in the labelled test entry', () => {
    for (const step of ['carrying', 'lift', 'upper', 'short']) expect(carried(checkpoint(fixture, step))).not.toContain('monocle');
    const prepared = checkpoint(fixture, 'workshop');
    expect(prepared.prepared).toBe(true);
    expect(carried(resume(prepared))).toContain('monocle');
  });

  it('welcomes the player again after turning back from a room without pictures', () => {
    const store = checkpoint(fixture, 'start');
    expect(store.visit(echo.room)).toBe(true);
    expect(store.leave()).toBe(false);
    expect(store.turnBack()).toBe(true);
    expect(beat(resume(store))).toBeNull();
    expect(store.visit(echo.room)).toBe(true);
    expect(beat(store)).toBe('cabinet.first-visit');
  });

  it('keeps every speaker example across a reload', () => {
    for (const [id, { handoverId }] of Object.entries(fixture.dialogue.examples)) {
      const raw = snapshot(exampleRun(fixture, id), 'rev', 'de');
      expect(() => restore(fixture, 'rev', raw, handoverId), id).not.toThrow();
    }
  });
});
