import { describe, expect, it } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { readDialogueJson } from '../../tools/playtest-p1/readDialogueJson.js';
import { createReader, traceSource } from '../../tools/script-reader/reader.js';
import { renderReader } from '../../tools/script-reader/renderReader.js';
import { resolveDialogue } from '../../src/engine/dialogue.js';

const { fixture } = loadFixture();
const trace = readDialogueJson(new URL('../../' + traceSource, import.meta.url));

describe('integrated script reader', () => {
  it('preserves ordered occurrences while partitioning the entire catalogue by unique ID', () => {
    const reader = createReader(fixture, trace);
    const run = reader.events.filter(event => event.type === 'dialogue');
    const ids = run.map(event => event.lineId);
    expect(ids).toEqual(trace.events.filter(event => event.type === 'dialogue').map(event => event.lineId));
    expect(ids.at(-1)).toBe(fixture.dialogue.refs.room.emptyMount);

    const clue = fixture.rooms[fixture.goal.room].interactions[0].lineWithout;
    expect(run.filter(event => event.lineId === clue).map(event => event.repeated)).toEqual([false, true]);
    for (const language of ['de', 'en']) {
      const hint = run.find(event => event.lineId === fixture.dialogue.refs.hint.item);
      expect(hint.text[language]).toContain(fixture.texts[language].items[fixture.goal.needs]);
    }

    const unique = new Set(ids);
    const remaining = reader.other.map(line => line.id);
    expect(reader.inRun).toBe(unique.size);
    expect(reader.total).toBe(Object.keys(fixture.dialogue.lines).length);
    expect(remaining).toEqual(Object.keys(fixture.dialogue.lines).filter(id => !unique.has(id)));
    expect(reader.other.every(line => line.triggers.length)).toBe(true);
  });

  it('assigns other dialogue to the rooms of its triggers', () => {
    const { rooms, other } = createReader(fixture, trace);
    expect(Object.keys(rooms)).toEqual(other.map(line => line.id));
    const { goal, circuit, transfer, dialogue: { refs } } = fixture;
    expect(rooms[refs.room.wrong]).toEqual([goal.room]);
    expect(rooms[refs.room.wrongSpot]).toEqual([transfer.room]);
    expect(rooms[refs.room.mountReady]).toEqual([circuit.room]);
    expect(rooms[refs.story.wrongGrille]).toEqual(['lower-corridor']);
    expect(rooms[refs.shown.register[fixture.goal.needs][0]]).toEqual([fixture.echo.room]);
    expect(rooms[refs.mismatch['monocle:lens-socket']]).toEqual([circuit.room]);
    expect(rooms[refs.guidance.sliders[0]]).toEqual([goal.room]);
    expect(rooms[refs.guidance.wiring[0]]).toEqual([circuit.room]);
    expect(rooms[fixture.arrival.reactions.registered]).toEqual(['arrival-vestibule']);
    expect(rooms[refs.case.retry[0]]).toEqual([]);
    expect(rooms[refs.shown.register.monocle[0]]).toEqual(['cabinet']);
    expect(rooms[refs.shown.ship.monocle[0]]).toEqual(['core', 'lower-corridor']);
    const known = new Set(Object.keys(fixture.texts.de.rooms));
    expect(Object.values(rooms).flat().filter(room => !known.has(room))).toEqual([]);
  });

  it('fails with the missing ID and precise trace location', () => {
    const broken = structuredClone(trace);
    const index = broken.events.findIndex(event => event.type === 'dialogue');
    broken.events[index].lineId = 'removed.example';
    expect(() => createReader(fixture, broken)).toThrow(`${traceSource}#/events/${index}: missing dialogue ID "removed.example"`);
    broken.events[index].lineId = 'constructor';
    expect(() => createReader(fixture, broken)).toThrow('missing dialogue ID "constructor"');
  });

  it('picks up a game source edit and escapes it when writing the document', () => {
    const copy = structuredClone(fixture);
    const opening = trace.events.find(event => event.type === 'dialogue');
    copy.dialogue.lines[opening.lineId].text.de = 'Teständerung <Probe> & Rückfrage';
    const gameLine = resolveDialogue(copy.dialogue.lines, opening.lineId, 'de', opening.parameters.de);
    const reader = createReader(copy, trace);
    expect(reader.events.find(event => event.type === 'dialogue').text.de).toBe(gameLine.text);
    const html = renderReader(reader, 'de', 'local-test', true);
    expect(html).toContain('Teständerung &lt;Probe&gt; &amp; Rückfrage');
    expect(html).not.toContain('Teständerung <Probe>');
  });

  it.each(['de', 'en'])('shows handover event IDs and named givers and items in %s', lang => {
    const reader = createReader(fixture, trace);
    const html = renderReader(reader, lang, 'local-test', true);
    for (const { eventId, afterLineId, sourceSpeakerId, itemId } of Object.values(fixture.dialogue.handovers)) {
      const shown = [...reader.other, ...reader.events.flatMap(event => event.line ?? [])];
      expect(shown).toContain(fixture.dialogue.lines[afterLineId]);
      const article = html.split(`data-line-id="${afterLineId}"`)[1].split('</article>')[0];
      expect(article).toContain(`<code>${eventId}</code>`);
      expect(article).toContain(fixture.mission.cast[sourceSpeakerId].name[lang]);
      expect(article).toContain(fixture.texts[lang].items[itemId]);
    }
  });
});
