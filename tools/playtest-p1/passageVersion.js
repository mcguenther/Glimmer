import { createHash } from 'node:crypto';

/** Identifies the content an entry was planned from. The reader and the game compute it on their own. */
export function passageVersion(fixture, trace) {
  return createHash('sha256').update(JSON.stringify([fixture, trace])).digest('hex').slice(0, 16);
}
