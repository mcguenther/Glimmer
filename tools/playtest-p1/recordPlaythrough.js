// Wrap only the disposable preview session. Record successful actions where the
// game accepts them, before their dialogue or the next scene can appear.
export function recordSession(store, cue) {
  function action(method, makeCue) {
    const run = store[method];
    store[method] = (...args) => {
      const room = store.state.save.location;
      const result = run(...args);
      if (result !== false) cue(makeCue(room, ...args));
      return result;
    };
  }
  action('visit', (_, room) => ({ action: 'enter', room }));
  action('leave', room => ({ action: 'leave', room, to: store.state.save.location }));
  action('search', room => ({ action: 'search', room }));
  action('markFound', (room, _, item) => ({ action: 'find', room, item: item.id }));
  action('inspect', (_, room, interaction) => ({ action: 'inspect', room, interaction }));
  action('useInteraction', (room, _, interaction, item) => ({ action: 'use', room, interaction: interaction.id, item }));
  action('useFixture', (_, interaction, item) => ({ action: 'use', room: store.lift.place, interaction, item }));
  action('combine', (room, first, second) => ({ action: 'combine', room, items: [first, second] }));
  action('tune', (room, mode, values) => ({
    action: 'tune', room, mode, ...(values && { values }), result: store.state.save.puzzle.result,
  }));
  action('acknowledgeTuning', room => ({ action: 'acknowledge-tuning', room }));
  action('wire', (room, mode, tile) => ({
    action: 'wire', room, mode, ...(mode === 'turn' && { tile }), result: store.state.save.circuit.result,
  }));
  action('consent', room => ({ action: 'consent', room }));
  action('send', room => ({ action: 'send', room }));
  return store;
}

export function recordDialogue(catalogue, emit, room, line, values = {}, delivery = 'speech') {
  const parameters = Object.fromEntries(catalogue[line.id].parameters
    .filter(key => values[key] != null)
    .map(key => [key, String(values[key])]));
  emit({ type: 'dialogue', room, lineId: line.id, speaker: line.speaker, parameters, delivery });
}
