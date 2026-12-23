export const vestibule = 'arrival-vestibule';
export const corridor = 'lower-corridor';
export const cell = 'scanner-cell';
export const scanner = 'pip-scanner';

export function beginArrival(save) {
  return { ...save, arrival: { phase: 'intro', line: 0, inside: true, found: [] } };
}

/** The preview's tutorial uses one saved transition for each find, handover and change of scene. */
export function arrivalAction(save, arrival, action) {
  const progress = save.arrival;
  if (!progress || save.location) return save;

  const { phase, line, inside, found } = progress;
  const move = (patch, changes) => ({ ...save, arrival: { ...progress, ...patch }, ...changes });

  if (action.type === 'advance') {
    // A callback from a dismissed or older line must never advance a different one.
    if (action.phase !== phase || action.line !== line) return save;
    const sequence = arrival.sequences[phase];
    if (!sequence) return save;
    if (line + 1 < sequence.length) return move({ line: line + 1 });
    const next = { intro: 'search', found: 'carry', registered: 'hatch', welcome: 'settled' };
    return move({ phase: next[phase], line: 0 });
  }

  if (action.type === 'find' && inside && phase === 'search') {
    if (!arrival.tools.some(tool => tool.id === action.item) || found.includes(action.item)) return save;
    const nextFound = [...found, action.item];
    if (nextFound.length < arrival.tools.length) return move({ found: nextFound });
    return move({ phase: 'found', found: nextFound }, {
      inventory: [...save.inventory, { room: vestibule, id: cell }],
    });
  }

  if (action.type === 'install' && inside && phase === 'carry' && action.item === cell) {
    const item = save.inventory.find(entry => entry.room === vestibule && entry.id === cell);
    if (!item) return save;
    return move({ phase: 'registered' }, {
      inventory: save.inventory.filter(entry => entry !== item),
      consumed: [...save.consumed, { ...item, by: scanner }],
    });
  }

  if (action.type === 'enter' && inside && (phase === 'hatch' || phase === 'settled')) {
    return move({ inside: false, phase: phase === 'hatch' ? 'welcome' : phase });
  }

  if (action.type === 'return' && !inside && phase === 'settled') return move({ inside: true });
  return save;
}

/** Rebuild the tutorial with the same commands used by the UI. */
export function replayArrival(store, expected) {
  const act = (type, options = {}) => store.arrival({ type, ...options });
  function advance() {
    const { phase, line } = store.state.save.arrival;
    return act('advance', { phase, line });
  }
  function finish() { while (advance()) {} }
  /** An interrupted scene goes on at the same line. */
  function resumeAt({ phase, line }) {
    for (let index = 0; index < line && store.state.save.arrival.phase === phase; index++) advance();
  }

  if (!Array.isArray(expected.found)) throw new Error('arrival finds');
  if (expected.phase === 'intro') {
    return resumeAt(expected);
  }
  finish();
  for (const item of expected.found) {
    if (!act('find', { item })) throw new Error('arrival find');
  }
  if (expected.phase === 'search') return;
  if (expected.phase === 'found') return resumeAt(expected);
  finish();
  if (expected.phase === 'carry') return;
  if (!act('install', { item: cell })) throw new Error('scanner install');
  if (expected.phase === 'registered') return;
  finish();
  if (expected.phase === 'hatch') return;
  if (!act('enter')) throw new Error('arrival hatch');
  if (expected.phase === 'welcome') {
    return resumeAt(expected);
  }
  finish();
}
