/**
 * A saved state of a story, or null when it does not fit the story any more: a renamed thing or a removed item would
 * leave the player stuck, so such a save is not used at all.
 */
export function restore(story, saved) {
  let state;
  try { state = JSON.parse(saved); } catch { return null; }
  const { place, things, items, done, skipped } = state ?? {};
  const known = (list, names) => Array.isArray(list) && list.every((name) => names.includes(name));
  const fits = Object.hasOwn(story.places, place)
    && Object.keys(story.things).every((thing) => story.things[thing].includes(things?.[thing]))
    && known(items, story.items) && known(done, Object.keys(story.steps));
  if (!fits) return null;
  return { place, things: Object.fromEntries(Object.keys(story.things).map((thing) => [thing, things[thing]])), items, done,
    ...known(skipped, Object.keys(story.steps)) && { skipped } };
}
