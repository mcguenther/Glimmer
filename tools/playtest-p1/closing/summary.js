import { vestibule } from '../arrival.js';

/**
 * What Register's closing log lists. The finds come from the story itself, in the order of its places: Pip's things in
 * the airlock, then every search of every room. Things that are only handed over or carried belong to no search.
 */
export function closingSummary({ arrival, rooms }, save, bells = []) {
  const searches = [
    { place: vestibule, items: arrival.tools, found: save.arrival?.found },
    ...Object.values(rooms).flatMap(({ id, items, laterSearches = [] }) =>
      [{ items }, ...laterSearches].map(search => ({ place: id, items: search.items, found: save.found[id] }))),
  ];
  const finds = searches.flatMap(({ place, items, found = [] }) => items.map(({ id }) => ({ id, place, found: found.includes(id) })));
  const found = finds.filter(entry => entry.found);
  return { finds, found: found.length, total: finds.length, bells: found.filter(({ id }) => bells.includes(id)).length };
}

/** „kein einziges Mal“, „einmal“, „23-mal“ */
export function timesText(ui, count, lang) {
  return (count > 1 ? ui.times : [ui.never, ui.once][count]).replace('{n}', new Intl.NumberFormat(lang).format(count));
}
