/**
 * Names the player can change. Texts hold `{mika}` instead of the name; `texts.names` lists each with its label and the
 * name it has at first. Write sentences that work with any name: no genitive, no play on its sound.
 */
const GAP = /\{(\w+)\}/g;

/** All texts with the names filled in; `chosen` are the player's own. */
export function fillNames(texts, chosen = {}) {
  const { names = {} } = texts;
  const fill = (value, language) => {
    if (typeof value === 'string') return value.replace(GAP, (gap, id) => chosen[id] || names[id]?.[language] || gap);
    if (Array.isArray(value)) return value.map((part) => fill(part, language));
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, fill(part, key)]));
    return value;
  };
  return { ...fill(texts), names };
}

/** What is wrong with the gaps, as sentences: an unknown one, or a name written out that would then never change. */
export function checkNames(texts) {
  const { names = {}, ...rest } = texts;
  const words = JSON.stringify(rest);
  const unknown = [...new Set([...words.matchAll(GAP)].map(([, id]) => id))].filter((id) => !names[id]);
  const fixed = Object.entries(names).filter(([, { de, en }]) => [de, en].some((name) => new RegExp(`(?<!\\p{L})${name}(?=s?(?!\\p{L}))`, 'u').test(words)));
  return [...unknown.map((id) => `{${id}}: there is no such name`), ...fixed.map(([id, { de }]) => `${de} is written out, use {${id}}`)];
}

/** What a player typed, made safe to show: one short line, or nothing. */
export const tidyName = (name) => String(name ?? '').replace(/[\s{}]+/g, ' ').trim().slice(0, 16);
