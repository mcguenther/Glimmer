import { describe, expect, it } from 'vitest';
import {
  bubblePlacement, checkDialogue, chooseReply, closesAfterLine, continuesAfterLine, dialogueStep, finishLine, greetingStep, openChoices, pointerWedge, savedDialogue,
  startDialogue,
} from '../../src/engine/dialogue.js';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { anchors, speakers } from '../../tools/playtest-p1/dialogues.js';
import dialogues from '../../tools/playtest-p1/dialogues.json' with { type: 'json' };

const sample = {
  speaker: 'door',
  anchors: { door: 'frame' },
  farewell: { en: 'Bye for now.', de: 'Bis später.' },
  again: { en: 'You again!', de: 'Du schon wieder!' },
  start: 'ask',
  nodes: {
    ask: {
      line: { en: 'Hello', de: 'Hallo' },
      choices: [
        { label: { en: 'Joke', de: 'Witz' }, response: { en: 'Ha', de: 'Ha' }, next: 'ask' },
        { label: { en: 'Kind', de: 'Nett' }, response: { speaker: 'pip', lineId: 'pip.ok' }, next: 'aside' },
      ],
    },
    aside: { speaker: 'voice', line: { en: 'Hm', de: 'Hm' }, next: 'end' },
    end: { line: { en: 'Bye', de: 'Tschüss' } },
  },
};
const offered = (state) => openChoices(sample, state).map(({ index }) => index);

describe('choice dialogue', () => {
  it('can play a closing response without using up the way to leave', () => {
    const { questions } = loadFixture().fixture.dialogue;
    const early = startDialogue(questions);
    const reply = chooseReply(questions, early, 3);
    expect(closesAfterLine(questions, early)).toBe(false);
    expect(closesAfterLine(questions, reply)).toBe(true);
    expect(dialogueStep(questions, reply).line.lineId).toBe('stillgrund.opening.pip-start');
    expect(savedDialogue(questions, reply)).toEqual({ node: 'questions', used: [] });
    expect(openChoices(questions, finishLine(questions, reply))).toHaveLength(4);
  });

  it('speaks the response, then follows on by itself until replies are needed', () => {
    let state = startDialogue(sample);
    expect(dialogueStep(sample, state)).toMatchObject({ end: false, line: { speaker: 'door', anchor: 'frame', text: { en: 'Hello' } } });
    expect(offered(state)).toEqual([0, 1]);
    expect(continuesAfterLine(sample, state)).toBe(false);
    expect(finishLine(sample, state)).toBe(state);
    state = chooseReply(sample, state, 1);
    const response = dialogueStep(sample, state);
    expect(response).toMatchObject({ line: { speaker: 'pip', lineId: 'pip.ok', anchor: null } });
    expect(response.reply.label.en).toBe('Kind');
    // While the response is spoken nothing is on offer, so a held or repeated key takes one action.
    expect(offered(state)).toEqual([]);
    expect(chooseReply(sample, state, 0)).toBe(state);
    expect(continuesAfterLine(sample, state)).toBe(true);
    state = finishLine(sample, state);
    expect(dialogueStep(sample, state)).toMatchObject({ line: { speaker: 'voice', text: { de: 'Hm' } } });
    expect(continuesAfterLine(sample, state)).toBe(true);
    state = finishLine(sample, state);
    expect(dialogueStep(sample, state).end).toBe(true);
    // At an end only the caller's farewell remains.
    expect(offered(state)).toEqual([]);
    expect(continuesAfterLine(sample, state)).toBe(false);
    expect(finishLine(sample, state)).toBe(state);
  });

  it('uses up chosen replies, also on a loop, and rejects replies that are not on offer', () => {
    let state = startDialogue(sample);
    expect(chooseReply(sample, state, 2)).toBe(state);
    expect(chooseReply(sample, state, -1)).toBe(state);
    state = finishLine(sample, chooseReply(sample, state, 0));
    expect(state).toEqual({ node: 'ask', reply: null, used: ['ask:0'] });
    expect(offered(state)).toEqual([1]);
    // The joke is gone; choosing it again changes nothing.
    expect(chooseReply(sample, state, 0)).toBe(state);
    expect(dialogueStep(sample, { node: 'missing', reply: null, used: [] })).toBeNull();
    expect(finishLine(sample, { node: 'missing', reply: null, used: [] })).toEqual({ node: 'missing', reply: null, used: [] });
  });

  it('remembers where a conversation stands and continues there', () => {
    let state = chooseReply(sample, startDialogue(sample), 0);
    // A chosen reply counts at once: leaving during its response continues after it.
    const saved = savedDialogue(sample, state);
    expect(saved).toEqual({ node: 'ask', used: ['ask:0'] });
    state = startDialogue(sample, JSON.parse(JSON.stringify(saved)));
    expect(state).toEqual({ node: 'ask', reply: null, used: ['ask:0'] });
    expect(offered(state)).toEqual([1]);
    const later = savedDialogue(sample, chooseReply(sample, state, 1));
    expect(later).toEqual({ node: 'aside', used: ['ask:0', 'ask:1'] });
    expect(startDialogue(sample, later).node).toBe('aside');
    // Unknown nodes and malformed entries fall back to a clean start.
    expect(startDialogue(sample, { node: 'gone', used: 'x' })).toEqual({ node: 'ask', reply: null, used: [] });
    expect(startDialogue(sample, { node: 'ask', used: ['ask:0', 'ask:0', 3] }).used).toEqual(['ask:0']);
    expect(startDialogue(sample, null)).toEqual({ node: 'ask', reply: null, used: [] });
  });

  it('greets a returning player briefly, but only where replies are waiting', () => {
    expect(greetingStep(sample, null)).toBeNull();
    const step = greetingStep(sample, { node: 'ask', used: ['ask:0'] });
    expect(step).toMatchObject({ greeting: true, reply: null, line: { speaker: 'door', anchor: 'frame', text: { en: 'You again!' } } });
    // At an end only the farewell waits, after the greeting.
    expect(greetingStep(sample, { node: 'end', used: [] })).not.toBeNull();
    // Lines that still follow on by themselves are spoken instead.
    expect(greetingStep(sample, { node: 'aside', used: [] })).toBeNull();
    expect(greetingStep({ ...sample, again: undefined }, { node: 'ask', used: [] })).toBeNull();
    // An unknown saved node resumes at the start, which waits for replies.
    expect(greetingStep(sample, { node: 'gone', used: [] })).not.toBeNull();
  });

  it('resumes a selected handover reply until its response finishes', () => {
    const { examples } = loadFixture().fixture.dialogue;
    const dialogue = examples['ranke-handover'];
    const start = startDialogue(dialogue);
    expect(dialogueStep(dialogue, start).handoverId).toBeUndefined();
    const reply = chooseReply(dialogue, start, 0);
    const pending = savedDialogue(dialogue, reply);
    expect(pending).toEqual({ node: 'bloom', used: ['bloom:0'], reply: 0 });
    expect(startDialogue(dialogue, pending)).toEqual(reply);
    expect(greetingStep(dialogue, pending)).toBeNull();
    expect(dialogueStep(dialogue, reply).handoverId).toBe('arboretum.bloom-loan');
    expect(openChoices(dialogue, reply)).toEqual([]);
    expect(closesAfterLine(dialogue, reply)).toBe(true);
    const completed = savedDialogue(dialogue, finishLine(dialogue, reply));
    expect(completed).toEqual({ node: 'bloom', used: ['bloom:0'] });
    expect(openChoices(dialogue, startDialogue(dialogue, completed))).toEqual([]);
    expect(startDialogue(dialogue, { ...pending, reply: 2 }).reply).toBeNull();
    expect(startDialogue(dialogue, { ...pending, used: [] }).reply).toBeNull();
    const automatic = examples['register-handover'];
    expect(closesAfterLine(automatic, startDialogue(automatic))).toBe(true);
    expect(dialogueStep(automatic, startDialogue(automatic)).handoverId).toBe('cabinet.fork-loan');
  });

  it('reports broken references, speakers, texts, farewells and unreachable nodes', () => {
    const lineSpeaker = (id) => (id === 'pip.ok' ? 'pip' : null);
    const known = { speakers: ['door', 'pip', 'voice'], langs: ['en', 'de'], lineSpeaker };
    expect(checkDialogue(sample, known)).toEqual([]);
    const broken = structuredClone(sample);
    broken.nodes.ask.choices[0].next = 'nowhere';
    broken.nodes.ask.choices[1].response = { speaker: 'door', lineId: 'pip.ok' };
    broken.nodes.aside.line.de = ' ';
    broken.nodes.end.speaker = 'stranger';
    broken.nodes.orphan = { line: { lineId: 'gone' } };
    broken.farewell.de = '';
    broken.again = { en: 'Again' };
    expect(checkDialogue(broken, known)).toEqual(expect.arrayContaining([
      'ask.1: missing next nowhere', 'ask.2: pip.ok is spoken by pip, not door', 'aside: missing de text',
      'end: unknown speaker stranger', 'orphan: missing line gone', 'orphan: unreachable', 'missing de farewell', 'again: missing de text',
    ]));
    expect(checkDialogue({ ...sample, start: 'none' }, known)).toContain('missing start none');
    expect(checkDialogue({ ...sample, again: undefined }, known)).toContain('missing again greeting');
    const crowded = structuredClone(sample);
    crowded.nodes.ask.choices = Array.from({ length: 9 }, () => sample.nodes.ask.choices[0]);
    expect(checkDialogue(crowded, known)).toContain('ask: more than eight choices');
  });
});

describe('speech placement', () => {
  it('points from the nearest bubble edge to a target outside it', () => {
    const rect = { left: 100, top: 20, width: 300, height: 100 };
    const [a, b, tip] = pointerWedge(rect, { x: 500, y: 300 }, { gap: 0 });
    expect(tip).toEqual({ x: 500, y: 300 });
    // The base stays on the bubble, clear of the rounded corner.
    for (const p of [a, b]) {
      expect(p.x).toBeGreaterThan(rect.left);
      expect(p.x).toBeLessThan(rect.left + rect.width + 10);
      expect(p.y).toBeLessThan(rect.top + rect.height + 10);
    }
    expect(pointerWedge(rect, { x: 200, y: 50 })).toBeNull();
    // The tip stops short of the target, so the anchor itself stays visible.
    expect(pointerWedge(rect, { x: 250, y: 160 }, { gap: 4 })[2]).toEqual({ x: 250, y: 156 });
    expect(pointerWedge(rect, { x: 250, y: 108 }, { inset: 14, gap: 4 })).toBeNull();
  });

  it('places a bubble beside its anchor on the side with more room', () => {
    expect(bubblePlacement(null)).toEqual({ side: 'center' });
    expect(bubblePlacement([65, 20, 23, 57])).toEqual({ side: 'left', end: 36.5 });
    expect(bubblePlacement([10, 20, 20, 50])).toEqual({ side: 'right', start: 31.5 });
  });
});

describe('preview speaker examples', () => {
  const { fixture } = loadFixture();

  it.each(Object.keys(dialogues))('%s uses known speakers, existing lines and both languages', (id) => {
    const dialogue = dialogues[id];
    const lineSpeaker = (lineId) => fixture.dialogue.lines[lineId]?.speaker ?? null;
    expect(checkDialogue(dialogue, { speakers: Object.keys(speakers), langs: ['en', 'de'], lineSpeaker })).toEqual([]);
    for (const lang of ['en', 'de']) expect(dialogue.title[lang]).toBeTruthy();
    expect(dialogue.talk?.anchor ? anchors[dialogue.scene]?.[dialogue.talk.anchor] : dialogue.talk?.kind).toBeTruthy();
    for (const name of Object.values(dialogue.anchors ?? {})) expect(anchors[dialogue.scene]?.[name]).toBeDefined();
    expect(dialogue.scene === 'hall' || Boolean(fixture.rooms[dialogue.scene])).toBe(true);
  });

  it('keeps the mission speaker IDs and lines it references', () => {
    for (const id of ['ship', 'pip', 'small-voice']) expect(fixture.mission.cast[id]).toBeDefined();
    const recordings = Object.values(fixture.dialogue.lines).filter(line =>
      line.voice.length && line.triggers.some(({ event }) => event === 'speaker-example'));
    expect(recordings.map(line => line.id)).toEqual([
      'core-enter.ship-warming', 'core-enter.voice-look', 'core-enter.pip-hum',
    ]);
    for (const line of recordings) expect(line.voice).toEqual(expect.arrayContaining(['en', 'de']));
    // Ship and Pip each speak on the Observation Deck and in a second room.
    const rooms = (speaker) => new Set(Object.values(dialogues).filter(d => Object.values(d.nodes).some(n =>
      [n.speaker ?? d.speaker, ...(n.choices ?? []).map(c => c.response.speaker ?? n.speaker ?? d.speaker)].includes(speaker))).map(d => d.scene));
    expect([...rooms('ship')]).toEqual(expect.arrayContaining(['observation-deck', 'core']));
    expect([...rooms('pip')]).toEqual(expect.arrayContaining(['observation-deck', 'core']));
  });

  it('keeps every room anchor inside its scene', () => {
    for (const [roomId, places] of Object.entries(anchors)) {
      for (const place of Object.values(places)) {
        if (place.box) {
          const [left, top, width, height] = place.box;
          expect(left + width).toBeLessThanOrEqual(100);
          expect(top + height).toBeLessThanOrEqual(100);
          continue;
        }
        const [x0, y0, x1, y1] = place.bbox;
        const { width, height } = fixture.rooms[roomId].scene;
        expect(x0 >= 0 && y0 >= 0 && x1 < width && y1 < height && x0 < x1 && y0 < y1).toBe(true);
      }
    }
  });
});
