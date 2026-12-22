import { describe, it, expect } from 'vitest';
import { lineFile, mergeMissionText, textFiles } from '../../src/engine/missionText.js';

const rooms = ['attic', 'attic-stairs'];
const both = (text) => ({ en: text, de: `${text} (de)` });
const files = () => ({
  names: { rooms: { attic: both('Attic') }, items: { key: both('Key') } },
  attic: { lines: { 'attic.clue': { speaker: 'cat', text: both('Meow') } } },
  'attic-stairs': { lines: {} },
  story: {
    lines: { 'intro.hello': { speaker: 'cat', text: both('Hello') } },
    helper: { idle: [both('Idle')], hint: [[both('Far')], [both('Near')], [both('There')]], found: [both('Found')] },
  },
});

describe('mission texts', () => {
  it('lists the files of a mission and rejects room ids that clash with them', () => {
    expect(textFiles(rooms)).toEqual(['names', 'attic', 'attic-stairs', 'story']);
    expect(() => textFiles(['story'])).toThrow('story');
  });

  it('finds the file of a line by its context', () => {
    for (const id of ['attic.clue', 'attic-enter.cat', 'attic-leave.cat']) expect(lineFile(id, rooms)).toBe('attic');
    expect(lineFile('attic-stairs-enter.cat', rooms)).toBe('attic-stairs');
    for (const id of ['intro.hello', 'attic-window.cat', 'cellar-enter.cat']) expect(lineFile(id, rooms)).toBe('story');
  });

  it('merges the files into one language', () => {
    expect(mergeMissionText(files(), rooms, 'de')).toEqual({
      rooms: { attic: 'Attic (de)' }, items: { key: 'Key (de)' },
      lines: { 'attic.clue': { speaker: 'cat', text: 'Meow (de)' }, 'intro.hello': { speaker: 'cat', text: 'Hello (de)' } },
      helper: { idle: ['Idle (de)'], hint: [['Far (de)'], ['Near (de)'], ['There (de)']], found: ['Found (de)'] },
    });
  });

  it('rejects a line id used in two files', () => {
    const twice = files();
    twice.story.lines['attic.clue'] = twice.attic.lines['attic.clue'];
    expect(() => mergeMissionText(twice, rooms, 'en')).toThrow('text/story.json: duplicate line id attic.clue');
  });
});
