/** What the closing log counts next to the story: clicks that hit nothing, help from Pip, pairs that do nothing together. */
const KEYS = ['misses', 'hints', 'mismatches'];

export const newCounts = () => Object.fromEntries(KEYS.map(key => [key, 0]));

/** The counts of a saved run, or null for a run from before there were any and for unreadable ones. */
export function savedCounts(value) {
  if (!KEYS.every(key => Number.isSafeInteger(value?.[key]) && value[key] >= 0)) return null;
  return Object.fromEntries(KEYS.map(key => [key, value[key]]));
}
