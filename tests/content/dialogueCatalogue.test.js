import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveDialogue } from '../../src/engine/dialogue.js';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { readDialogueJson } from '../../tools/playtest-p1/readDialogueJson.js';

const fixtureFile = 'tools/playtest-p1/fixture.json';
const pack = 'public/missions/small-misunderstanding';
const definition = readDialogueJson(fixtureFile);
const { fixture, assets } = loadFixture();
const { lines, refs } = fixture.dialogue;

/** Runs with a copy of the mission in which one text file can be changed. */
function withEditableText(file, run) {
  const temp = mkdtempSync(join(tmpdir(), 'glimmer-dialogue-'));
  try {
    const mission = join(temp, 'missions', definition.mission);
    mkdirSync(mission, { recursive: true });
    for (const path of ['mission.json', 'audio', 'rooms', 'helper.svg']) {
      symlinkSync(resolve(pack, path), join(mission, path));
    }
    cpSync(join(pack, 'text'), join(mission, 'text'), { recursive: true });
    const source = join(mission, 'text', file);
    const original = readFileSync(source, 'utf8');
    run(temp, source, original);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function atJsonPointer(location) {
  const [file, fragment] = location.split('#');
  return fragment.slice(1).split('/').reduce((value, part) =>
    value[part.replaceAll('~1', '/').replaceAll('~0', '~')], readDialogueJson(file));
}

describe('P5.2 shared dialogue catalogue', () => {
  it('covers the effective spoken and character-attributed lines in both languages', () => {
    expect(Object.keys(lines)).toHaveLength(209);
    expect(Object.values(lines).filter(line => line.triggers.some(({ event }) => event === 'speaker-example'))).toHaveLength(58);
    for (const line of Object.values(lines)) {
      expect(lines[line.id]).toBe(line);
      expect(fixture.mission.cast[line.speaker]).toBeDefined();
      expect(line.triggers.length).toBeGreaterThan(0);
      expect(Object.isFrozen(line.triggers)).toBe(true);
      for (const lang of ['en', 'de']) {
        const source = atJsonPointer(line.source[lang]);
        expect(line.text[lang]).toBe(typeof source === 'string' ? source : source.text);
        expect(resolveDialogue(lines, line.id, lang)?.text).toBe(line.text[lang]);
      }
    }
    expect(Object.isFrozen(lines)).toBe(true);
    expect(Object.isFrozen(refs.guidance.sliders)).toBe(true);
    expect(Object.values(lines).flatMap(({ source }) => Object.values(source))).not.toContain(
      fixtureFile + '#/ui/en/goal',
    );
    expect(Object.keys(lines)).not.toContain('observation-deck.dark-corner-without');
    expect(Object.keys(lines)).not.toContain('intro.ship-start');
    expect(Object.keys(refs.guidance)).not.toContain('search');
  });

  it('indexes each handover by event and binds it to its line, giver and inventory item', () => {
    const { examples, handovers } = fixture.dialogue;
    expect(Object.keys(handovers)).toEqual(['cabinet.fork-loan', 'arboretum.bloom-loan']);
    for (const [exampleId, line, speaker, itemId, searchRequired] of [
      ['register-handover', examples['register-handover'].nodes.loan.line, 'register', 'tuning-fork', true],
      ['ranke-handover', examples['ranke-handover'].nodes.bloom.choices[0].response, 'ranke', 'lantern-bloom', false],
    ]) {
      const { handoverId, scene } = examples[exampleId];
      const handover = handovers[handoverId];
      expect(handover).toMatchObject({ eventId: handoverId, afterLineId: line.lineId, sourceSpeakerId: speaker, itemId, room: scene, searchRequired });
      expect(line.handoverId).toBe(handoverId);
      expect(atJsonPointer(handover.source)).toEqual({ eventId: handoverId, sourceSpeakerId: speaker, itemId, searchRequired });
      expect(lines[line.lineId].speaker).toBe(speaker);
      expect(lines[line.lineId].triggers).toContainEqual({ ...handover, event: 'dialogue-handover' });
      expect(fixture.rooms[scene].items).toContainEqual(expect.objectContaining({ id: itemId, inventory: true }));
    }
  });

  it('keeps alternate replies, guidance levels, inspections and repeated triggers identifiable', () => {
    expect(refs.room.dark).toBe(refs.entry.dark);
    expect(refs.entry.light).toBe(refs.entry.dark);
    expect(refs.entry.assemble).toBe(refs.entry.socket);
    expect(refs.guidance.returnWith).toEqual(refs.guidance.carry);
    expect(lines[refs.entry.dark].triggers.map(({ event }) => event)).toEqual([
      'entry', 'entry', 'inspect-dark-corner',
    ]);
    expect(fixture.rooms['observation-deck'].interactions[0].lineWithout).toBe(refs.room.dark);
    expect(refs.guidance.wiring).toHaveLength(3);
    expect(Object.keys(refs.inspect)).toHaveLength(6);
    expect(Object.keys(refs.mismatch)).toHaveLength(3);
    expect(lines[refs.case.pairResult].triggers[0].event).toBe('inspect-item-pair');
    expect(lines[refs.room.last].triggers[0].event).toBe('finale-reply');
    expect(lines[refs.hint.item].parameters).toEqual(['item', 'name']);
    expect(resolveDialogue(lines, refs.hint.item, 'de', { name: 'Pip', item: 'Monokel' }).text).toBe('Pip sucht: Monokel');
  });

  it('answers every failed combination and every shown item', () => {
    const { pairs, retry } = refs.case;
    const inventory = Object.keys(refs.inspect).filter(id => id !== 'scanner-cell');
    expect(pairs['monocle:lantern-bloom']).toBe(pairs['lantern-bloom:monocle']);
    expect(Object.keys(pairs).flatMap(key => key.split(':')).filter(id => !inventory.includes(id))).toEqual([]);
    for (const useful of [fixture.pair, fixture.recipe.inputs]) expect(pairs[useful.join(':')]).toBeUndefined();
    expect(retry).toHaveLength(6);
    expect(Object.keys(refs.shown)).toEqual(['pip', 'register', 'ranke', 'ship']);
    for (const [speaker, answers] of Object.entries(refs.shown)) {
      expect(Object.keys(answers).sort(), speaker).toEqual(['default', ...inventory].sort());
      for (const ids of Object.values(answers)) expect(lines[ids[0]].speaker).toBe(speaker);
    }
  });

  it('reflects one changed source in the reader entry and in the game resolver, with current recordings only', () => {
    withEditableText('story.json', (publicDir, source, original) => {
      const id = refs.room.answer;
      const translated = JSON.parse(original);
      translated.lines[id].text.en = 'This reply was edited for a local review.';
      writeFileSync(source, JSON.stringify(translated));
      const { fixture: changed, assets: changedAssets } = loadFixture(publicDir, definition);
      expect(changed.dialogue.lines[id].text.en).toBe(translated.lines[id].text.en);
      expect(resolveDialogue(changed.dialogue.lines, id, 'en')).toMatchObject({
        text: translated.lines[id].text.en, voiced: false,
      });
      expect(resolveDialogue(changed.dialogue.lines, id, 'de')).toMatchObject({ voiced: true });
      expect(assets.has(`missions/${definition.mission}/audio/voice/en/${id}.mp3`)).toBe(true);
      expect(changedAssets.has(`missions/${definition.mission}/audio/voice/en/${id}.mp3`)).toBe(false);
    });
  });

  it('resolves reused recordings and selected replies through the same speaker example catalogue', () => {
    const { warming, hum } = fixture.dialogue.examples.core.nodes;
    const id = warming.line.lineId;
    expect(id).toBe('core-enter.ship-warming');
    expect(lines[id].triggers).toEqual([expect.objectContaining({ event: 'speaker-example', room: 'core' })]);
    expect(resolveDialogue(lines, hum.choices[0].labelId, 'de')).toMatchObject({ speaker: 'visitor', voiced: false });
    withEditableText('core.json', (publicDir, source, original) => {
      const translated = JSON.parse(original);
      translated.lines[id].text.en = 'Changed recording text.';
      writeFileSync(source, JSON.stringify(translated));
      const { fixture: changed, assets: changedAssets } = loadFixture(publicDir, definition);
      expect(resolveDialogue(changed.dialogue.lines, id, 'en')).toMatchObject({ text: 'Changed recording text.', voiced: false });
      expect(resolveDialogue(changed.dialogue.lines, id, 'de')).toMatchObject({ voiced: true });
      expect(changedAssets.has(`missions/${definition.mission}/audio/voice/en/${id}.mp3`)).toBe(false);
    });
  });

  it('diagnoses missing translations and duplicate IDs at the source, before JSON discards a duplicate', () => {
    withEditableText('story.json', (publicDir, source, original) => {
      const id = refs.room.answer;
      const translated = JSON.parse(original);
      delete translated.lines[id].text.en;
      writeFileSync(source, JSON.stringify(translated));
      expect(() => loadFixture(publicDir, definition)).toThrow(
        `text/story.json#/lines/${id}/text/en: missing en translation for ${id}`,
      );
      const duplicate = original.replace('"lines": {', `"lines": { "${id}": {"text":"duplicate"},`);
      expect(duplicate).not.toBe(original);
      writeFileSync(source, duplicate);
      expect(() => loadFixture(publicDir, definition)).toThrow(
        new RegExp(`text/story\\.json:\\d+:\\d+#/lines/${id}: duplicate key ${id}; first at`),
      );
    });
  });

  it('diagnoses unresolved fixture references and a missing draft in both languages', () => {
    const changed = structuredClone(definition);
    changed.entryLines.tune = 'missing.entry';
    changed.ui.en.mismatches['invented-item:lens-socket'] = 'Test';
    changed.ui.de.mismatches['invented-item:lens-socket'] = 'Test';
    delete changed.ui.en.lastNote;
    delete changed.ui.de.lastNote;
    expect(() => loadFixture('public', changed)).toThrow(new RegExp([
      'fixture.json#/entryLines/tune: unresolved line reference missing.entry',
      'fixture.json#/ui/en/lastNote: missing en translation',
      'fixture.json#/ui/de/lastNote: missing de translation',
      'fixture.json#/ui/en/mismatches/invented-item:lens-socket: unresolved item',
    ].join('[\\s\\S]*')));
  });

  it('uses a recorded entry override and treats a repeated reference as a second trigger', () => {
    const changed = structuredClone(definition);
    changed.entryLines.dark = definition.entryLines.explore;
    const { fixture } = loadFixture('public', changed);
    expect(fixture.dialogue.refs.entry.dark).toBe(refs.entry.explore);
    expect(fixture.dialogue.refs.room.dark).toBe(refs.room.dark);
    expect(fixture.dialogue.lines[refs.entry.explore].triggers.map(({ key }) => key)).toEqual(['explore', 'dark']);
  });
});
