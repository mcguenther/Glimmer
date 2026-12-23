/**
 * A run as a short text for a link or QR code. Everything is in the text itself: no server, no account.
 * The game knows most words of a run (rooms, objects, scenes), so the text only carries their numbers.
 * `words` therefore may only grow at its end: a changed order would turn older links into other runs.
 */
const FORMAT = '1';
const FIRST = 0x80;
const MAX_LENGTH = 8000;
const strings = /"((?:[^"\\]|\\.)*)"/g;

const through = (bytes, stream) => new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();

/** @param {object} run plain JSON data @param {string[]} words */
export async function encodeRun(run, words) {
  const numbers = new Map(words.map((word, index) => [word, String.fromCharCode(FIRST + index)]));
  const json = JSON.stringify(run).replace(/[^\0-\x7f]/g, char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
  const text = json.replace(strings, (quoted, word) => numbers.get(word) ?? quoted);
  const bytes = new Uint8Array(await through(new TextEncoder().encode(text), new CompressionStream('deflate-raw')));
  return FORMAT + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** The run in a code. Rejects when the code is damaged or from an unknown format; its content is not checked. */
export async function decodeRun(code, words) {
  if (code[0] !== FORMAT || code.length > MAX_LENGTH) throw new Error('unknown save code');
  const bytes = Uint8Array.from(atob(code.slice(1).replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
  const text = new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw')));
  return JSON.parse(text.replace(/[^\0-\x7f]/g, (char) => {
    const word = words[char.charCodeAt(0) - FIRST];
    if (word === undefined) throw new Error('unknown word in save code');
    return JSON.stringify(word);
  }));
}

/** The part of an address after `#`. Browsers do not send it to the server. */
export const codeHash = code => `#save=${code}`;

/** Find the code in a link, in the text around it or in an address's hash. */
export const findCode = text => /#save=([\w-]+)/.exec(text)?.[1] ?? null;
