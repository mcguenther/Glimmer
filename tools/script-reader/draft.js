import { fileURLToPath } from 'node:url';
import { readDialogueJson } from '../playtest-p1/readDialogueJson.js';

export const draftSource = 'docs/stillgrund-script/act-i.de.json';
// Marks exports from the planned draft. Some line IDs also exist in the game catalogue.
export const draftTarget = 'act-i-draft';

export function loadDraft() {
  return readDialogueJson(fileURLToPath(new URL('../../' + draftSource, import.meta.url)));
}

/** The draft lines in the shape the edit tools use for catalogue lines. German only. */
export function draftLines(draft) {
  return Object.entries(draft.lines).map(([id, line]) => ({
    id,
    speaker: line.speaker,
    text: { de: line.text },
    source: { de: `${draftSource}#/lines/${id.replaceAll('~', '~0').replaceAll('/', '~1')}/text` },
    parameters: [...new Set([...line.text.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map(match => match[1]))],
  }));
}
