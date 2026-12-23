import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { encode } from 'uqr';
import { codeHash, decodeRun, encodeRun, findCode } from '../../src/engine/saveCode.js';
import words from '../../tools/playtest-p1/saveWords.json' with { type: 'json' };
import { restore } from '../../tools/playtest-p1/runs.js';
import { allTalked, fixture, revision, saveWordsOf, sentRuns } from './saveWordsOf.js';

const link = code => `https://playglimmer.de/spielen/eigentlich-nur-ein-kleines-missverstaendnis/${codeHash(code)}`;

describe('save codes', () => {
  it('carries a run from every part of the story to a device that can continue it', async () => {
    for (const run of sentRuns()) {
      const received = await decodeRun(findCode(`Glimmer: ${link(await encodeRun(run, words))}\n`), words);
      expect(received).toEqual(run);
      expect(restore(fixture, revision, JSON.stringify(received)).store.state.save).toEqual(run.save);
    }
  });

  it('stays small enough for a QR code that a camera can read', async () => {
    const run = { ...sentRuns().at(-1), conversations: allTalked() };
    run.save.arrival = { phase: 'settled', line: 0, inside: false, found: fixture.arrival.tools.map(({ id }) => id) };
    expect(encode(link(await encodeRun(run, words)), { ecc: 'L', border: 0 }).size).toBeLessThanOrEqual(101);
  });

  it('knows every word, each one once, and keeps the numbers of the first release', () => {
    expect(saveWordsOf().filter(word => !words.includes(word)), 'add these at the end of saveWords.json').toEqual([]);
    expect(new Set(words).size).toBe(words.length);
    // Links and files with these numbers exist. Never reorder or remove a word.
    expect(createHash('sha256').update(words.slice(0, 168).join()).digest('hex').slice(0, 16)).toBe('6e30918f3781c332');
  });

  it('writes unknown words and other letters in full', async () => {
    const run = { note: 'Grüße "✓" \\ 🐐', list: ['core', 'brand-new'] };
    expect(await decodeRun(await encodeRun(run, words), words)).toEqual(run);
  });

  it('rejects damaged and unknown codes', async () => {
    const code = await encodeRun(sentRuns()[0], words);
    for (const broken of ['', '1', '1%', `2${code.slice(1)}`, code.slice(0, -9), '1'.repeat(9000)]) {
      await expect(decodeRun(broken, words), broken.slice(0, 20)).rejects.toThrow();
    }
    await expect(decodeRun(code, [])).rejects.toThrow('unknown word');
    expect(findCode('https://playglimmer.de/')).toBe(null);
  });
});
