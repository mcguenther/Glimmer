export const VERBS = ['use', 'talk', 'look'];
/** Keys of conditions and effects that no thing or item may be called. */
export const RESERVED = ['has', 'lacks', 'done', 'undone', 'gain', 'lose', 'go'];

const list = (value) => [value].flat();

/** Whether a state meets a condition; scenes use the same format to choose pictures. */
export function holds(state, condition = {}) {
  return Object.entries(condition).every(([key, want]) => {
    if (key === 'has') return want.every((item) => state.items.includes(item));
    if (key === 'lacks') return want.every((item) => !state.items.includes(item));
    if (key === 'done') return want.every((id) => state.done.includes(id));
    if (key === 'undone') return want.every((id) => !state.done.includes(id));
    return list(want).includes(state.things[key]);
  });
}

/** The rules of one story as pure functions over a plain state. The data must pass checkStory. */
export function createStory(data) {
  const steps = Object.entries(data.steps);

  const start = () => ({ place: data.start.place, things: { ...data.start.things }, items: [...(data.start.items ?? [])], done: [] });
  const isOpen = (state, id, step) => (step.at === undefined || list(step.at).includes(state.place))
    && (!step.do.with || state.items.includes(step.do.with))
    && !(step.once && state.done.includes(id))
    && holds(state, step.when);
  // `say` tells the replies of a conversation apart, so it has to match exactly as well.
  const stepsFor = (state, action) => steps
    .filter(([id, step]) => [...VERBS, 'with', 'say'].every((key) => step.do[key] === action[key]) && isOpen(state, id, step))
    .map(([id]) => id);

  function perform(state, action) {
    const [id] = stepsFor(state, action);
    if (id === undefined) return null;
    const { then = {} } = data.steps[id];
    const { gain = [], lose = [], go: place = state.place, ...changes } = then;
    const items = [...new Set([...state.items, ...gain])].filter((item) => !lose.includes(item));
    const done = state.done.includes(id) ? [...state.done] : [...state.done, id];
    return { state: { place, things: { ...state.things, ...changes }, items, done }, step: id };
  }

  // Of several steps that fit one action only the first can ever happen, so only that one is open.
  const actions = (state) => steps
    .filter(([id, step]) => isOpen(state, id, step) && stepsFor(state, step.do)[0] === id)
    .map(([id, step]) => ({ step: id, do: { ...step.do } }));

  const exits = (state) => Object.entries(data.places[state.place].exits ?? {})
    .filter(([, exit]) => holds(state, exit.when))
    .map(([place]) => place);
  const go = (state, place) => (exits(state).includes(place) ? { ...state, things: { ...state.things }, items: [...state.items], done: [...state.done], place } : null);

  return { start, holds, isEnd: (state) => holds(state, data.end), stepsFor, perform, actions, exits, go };
}
