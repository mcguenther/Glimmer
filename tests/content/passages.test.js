import { describe, expect, it } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { openPassage, planPassages } from '../../tools/playtest-p1/passages.js';
import { passageVersion } from '../../tools/playtest-p1/passageVersion.js';
import { readDialogueJson } from '../../tools/playtest-p1/readDialogueJson.js';
import { createReader } from '../../tools/script-reader/reader.js';

const { fixture } = loadFixture();
const trace = readDialogueJson(new URL('../../tools/playtest-p1/validatedPlaythrough.json', import.meta.url));
const { plans, problem } = planPassages(fixture, trace);
const { refs } = fixture.dialogue;
const planOf = lineId => plans.find(plan => plan.lineId === lineId);

describe('entries from script passages', () => {
  it('has one plan per passage and reaches every entry through legal actions', () => {
    expect(problem).toBeNull();
    const reader = createReader(fixture, trace);
    const order = [...reader.events.filter(event => event.type === 'dialogue').map(event => event.lineId), ...reader.other.map(line => line.id)];
    expect(plans.map(plan => plan.lineId)).toEqual(order);
    for (const plan of plans) {
      if (plan.steps) expect(() => openPassage(fixture, trace.events, plan), plan.lineId).not.toThrow();
      else expect(() => openPassage(fixture, trace.events, plan)).toThrow();
    }
    // Lines which this run can never reach. A new one here needs a look.
    expect(plans.filter(plan => plan.reason).map(plan => plan.lineId)).toEqual([
      refs.room.wrongMount, refs.room.wrongSpot, refs.hint.spot,
      'adventure.encounter.register-handover.farewell', 'adventure.encounter.register-handover.again',
      fixture.arrival.reactions.unpowered,
    ]);
  });

  it('stops right before the line with the state the player would have', () => {
    const clue = planOf(fixture.rooms[fixture.goal.room].interactions[0].lineWithout);
    expect(clue.steps).toEqual([{ do: 'inspect', interaction: fixture.goal.interaction }]);
    const atConsole = openPassage(fixture, trace.events, clue).state;
    expect(atConsole.save).toMatchObject({ location: fixture.goal.room, inventory: [], searching: false });
    expect(atConsole.save.puzzle).toBeUndefined();

    const memory = openPassage(fixture, trace.events, planOf(refs.room.memory)).state;
    expect(memory.save.location).toBe(fixture.echo.room);
    expect(memory.save.puzzle.result).toBe('solved');
    expect(memory.save.found[fixture.echo.room]).not.toContain(fixture.echo.item);
    const after = openPassage(fixture, trace.events, planOf(refs.entry.ascend)).state;
    expect(after.save.found[fixture.echo.room]).toContain(fixture.echo.item);
    expect(after.entries).not.toContain('ascend');
  });

  it('refuses entries after the point where the recorded run no longer fits the game', () => {
    const broken = structuredClone(trace);
    const index = broken.events.findIndex(event => event.item === fixture.goal.needs && event.action === 'find');
    broken.events.splice(index, 1);
    const result = planPassages(fixture, broken);
    expect(result.problem).toMatch(/use$/);
    expect(result.plans[0].steps).toEqual([]);
    expect(result.plans.find(plan => plan.lineId === refs.room.last).reason).toBe('run');
    expect(() => openPassage(fixture, broken.events, planOf(refs.room.memory))).toThrow('use');
  });

  it('changes the version with the text and with the run', () => {
    const version = passageVersion(fixture, trace);
    expect(passageVersion(loadFixture().fixture, structuredClone(trace))).toBe(version);
    const edited = structuredClone(fixture);
    edited.dialogue.lines[refs.room.last].text.de += ' Neu.';
    expect(passageVersion(edited, trace)).not.toBe(version);
    expect(passageVersion(fixture, { ...trace, events: trace.events.slice(1) })).not.toBe(version);
  });
});
