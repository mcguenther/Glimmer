/**
 * Pictures of the targets the preview painted itself (`items.json`, made by
 * assets-src/stillgrund/cabinet-resonance/build.py), under the paths they would have in the mission pack.
 */
export const paintedItems = Object.fromEntries(Object.entries(import.meta.glob('./items/*/*', { eager: true, import: 'default', query: '?url' }))
  .map(([path, url]) => [`rooms/cabinet/${path.slice(2)}`, url]));
