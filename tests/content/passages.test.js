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
    const { guidance, story, shown } = refs;
    const line = id => `stillgrund.${id}`;
    expect(plans.filter(plan => plan.reason).map(plan => plan.lineId).sort()).toEqual([
      // The ring for the lens is not in the preview yet, so the run ends at the empty mount.
      refs.entry.connect, refs.room.sent, refs.room.last, refs.room.answer, refs.room.circuitStart, refs.room.mountReady,
      refs.case.assemblyResult, ...['monocle:dark-corner', 'monocle:lens-socket'].map(key => refs.mismatch[key]),
      ...['monocle', 'resonance-lens'].map(id => refs.inspect[id]),
      ...['assemble', 'socket', 'connect', 'wiring'].flatMap(key => guidance[key]),
      // Register's list before the console, or the sound before the lift.
      ...guidance.askFork, guidance.liftNoMagnet[2], line('cabinet.choice.lift'), line('cabinet.register-lift'),
      line('cabinet.register-magnet-loan'), line('cabinet.register-more'), line('cabinet.choice.borrow-fork'),
      line('cabinet.register-fork-found'), line('cabinet.register-fork-lent'), line('lift.pip-unlocked-sound-ready'),
      line('core.ship-tuned-sender-ready'), line('core.pip-return'),
      // Pairs and answers for items this run never brings together, or never carries to that figure.
      ...['monocle:lodestone', 'monocle:lift-service-key', 'monocle:lantern-bloom', 'tuning-fork:lantern-bloom',
        'tuning-fork:focusing-prism', 'lodestone:resonance-lens'].map(key => refs.case.pairs[key]),
      ...['default', 'monocle', 'resonance-lens'].flatMap(item => Object.values(shown).flatMap(answers => answers[item])),
      ...['lift-service-key', 'lantern-bloom', 'focusing-prism'].flatMap(item => shown.register[item]),
      ...['tuning-fork', 'focusing-prism'].flatMap(item => shown.ranke[item]),
      ...['lantern-bloom', 'focusing-prism'].flatMap(item => shown.ship[item]),
      fixture.arrival.reactions.unpowered, refs.hint.spot,
    ].sort());
    expect(planOf(story.registerReturn).steps).toEqual([{ do: 'talk', speaker: 'register' }]);
  });

  it('stops right before the line with the state the player would have', () => {
    const clue = planOf(fixture.rooms[fixture.goal.room].interactions[0].lineWithout);
    expect(clue.steps).toEqual([{ do: 'inspect', interaction: fixture.goal.interaction }]);
    const atConsole = openPassage(fixture, trace.events, clue).state;
    expect(atConsole.save).toMatchObject({ location: fixture.goal.room, inventory: [], searching: false });
    expect(atConsole.save.puzzle).toBeUndefined();

    // Every line of a scene can be entered on its own, with what the lines before it have handed over.
    const loan = openPassage(fixture, trace.events, planOf('stillgrund.cabinet.pip-loans')).state;
    expect(loan.save.story.playing).toMatchObject({ id: 'cabinet.catalogue-complete' });
    expect(loan.save.inventory).toEqual([{ room: fixture.echo.room, id: fixture.goal.needs }]);
    const echo = openPassage(fixture, trace.events, planOf('stillgrund.cabinet.echo-ship')).state;
    expect(echo.save.location).toBe(fixture.echo.room);
    expect(echo.save.puzzle.result).toBe('solved');
    expect(echo.save.found[fixture.echo.room]).toContain(fixture.echo.item);
    // The lift is an action of its own, in front of its close-up.
    const grille = planOf(refs.story.grille);
    expect(grille.steps).toEqual([{ do: 'open-lift' }, { do: 'inspect', interaction: 'lift-grille' }]);
    expect(openPassage(fixture, trace.events, planOf('stillgrund.upper.pip-arrival')).state).toMatchObject({ upper: true, save: { location: null } });
    const garden = openPassage(fixture, trace.events, planOf(refs.entry.garden)).state;
    expect(garden.entries).not.toContain('garden');
  });

  it('refuses entries after the point where the recorded run no longer fits the game', () => {
    const broken = structuredClone(trace);
    const loan = 'stillgrund.cabinet.register-fork-loan';
    const index = broken.events.findIndex(event => event.lineId === loan);
    broken.events.splice(index, 1);
    const result = planPassages(fixture, broken);
    expect(result.problem).toMatch(/leave$/);
    expect(result.plans[0].steps).toEqual([]);
    // Register never gets to the loan, so nothing after it is offered.
    const lines = broken.events.filter(event => event.type === 'dialogue');
    const next = lines.findIndex(event => event.lineId === 'stillgrund.cabinet.pip-loans');
    expect(result.plans.slice(0, next).every(plan => plan.steps)).toBe(true);
    const rejected = lines.findIndex(event => event.lineId === refs.story.liftLocked);
    expect(result.plans.slice(rejected, lines.length).every(plan => plan.reason === 'run')).toBe(true);
    expect(() => openPassage(fixture, broken.events, planOf('stillgrund.cabinet.echo-ship'))).toThrow('leave');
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
