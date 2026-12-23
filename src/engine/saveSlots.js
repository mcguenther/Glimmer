/**
 * The runs a player has put aside, next to the automatic save of the running one. A run is kept as the
 * text the game wrote, so this module needs to know nothing about it. `previous` is the run that was
 * going on before another one was loaded.
 */
export const SLOTS_VERSION = 1;
export const SLOT_COUNT = 5;

const emptySlots = () => ({ version: SLOTS_VERSION, slots: Array(SLOT_COUNT).fill(null), previous: null });

/**
 * `locked`: there is something this version cannot read, for example from a newer one. It must stay as it is.
 * @param {Storage|undefined} storage
 */
export function loadSlots(storage, key) {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return emptySlots();
    const data = JSON.parse(raw);
    if (data?.version !== SLOTS_VERSION || !Array.isArray(data.slots) || data.slots.length > SLOT_COUNT) return { ...emptySlots(), locked: true };
    return { ...emptySlots(), previous: data.previous ?? null, slots: Array.from({ length: SLOT_COUNT }, (_, i) => data.slots[i] ?? null) };
  } catch {
    return { ...emptySlots(), locked: true };
  }
}

/** Change what is stored now, which another tab may have written. @returns {object|null} the new slots, or null if nothing was written */
export function changeSlots(storage, key, change) {
  const before = loadSlots(storage, key);
  if (before.locked || !storage) return null;
  const after = { ...before, ...change(before) };
  try {
    storage.setItem(key, JSON.stringify(after));
    return after;
  } catch {
    return null;
  }
}

/** Fill one slot, or empty it with null. */
export const withSlot = (slots, index, entry) => slots.map((old, i) => (i === index ? entry : old));

/** "today, 14:32", "Sunday, 17:45" or "Dec 3, 2026, 16:20", in the player's own time zone. */
export function savedAtLabel(time, now, lang) {
  if (!Number.isFinite(time)) return '';
  const day = value => { const d = new Date(value); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000; };
  const ago = day(now) - day(time);
  const show = options => new Intl.DateTimeFormat(lang, options).format(time);
  const date = ago === 0 || ago === 1 ? new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(-ago, 'day')
    : ago > 1 && ago < 7 ? show({ weekday: 'long' }) : show({ dateStyle: 'medium' });
  return `${date}, ${show({ timeStyle: 'short' })}`;
}
