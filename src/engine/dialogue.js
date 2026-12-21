/** Resolve a catalogue entry for display. Keep unsupplied placeholders visible. */
export function resolveDialogue(catalogue, id, lang, values = {}) {
  const line = catalogue && Object.hasOwn(catalogue, id) ? catalogue[id] : null;
  if (!line) return null;
  const template = line.text[lang];
  if (typeof template !== 'string') return null;
  const text = template.replace(/\{(\w+)\}/g, (placeholder, key) =>
    Object.hasOwn(values, key) ? String(values[key] ?? placeholder) : placeholder);
  return { id, speaker: line.speaker, text, voiced: line.voice.includes(lang) };
}

/** Freeze both the catalogue index and its exported records after transport. */
export function freezeDialogue(value) {
  Object.values(value).filter(child => child && typeof child === 'object').forEach(freezeDialogue);
  return Object.freeze(value);
}
