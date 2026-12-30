export const VERBS = ['use', 'talk', 'look'];
/** Keys of conditions and effects that no thing or item may be called. */
export const RESERVED = ['has', 'lacks', 'done', 'undone', 'gain', 'lose', 'go'];

/** What tells one action from another. */
export const ACTION = [...VERBS, 'with', 'say', 'auto'];
/** An `auto` step happens by itself, once, as soon as it is open in the place where the figure is. */
export const isOnce = (step) => Boolean(step.once || step.do.auto);
/** The single actions behind a `do`: a verb may name several targets that do the same, `with` several items. */
export const actionsOf = (action) => Object.entries(action).reduce(
  (all, [key, value]) => all.flatMap((one) => [value].flat().map((each) => ({ ...one, [key]: each }))), [{}],
);

const list = (value) => [value].flat();

/** Whether a state meets a condition; scenes use the same format to choose pictures. */
export function holds(state, condition = {}) {
  return Object.entries(condition).every(([key, want]) => {
    if (key === 'has') return want.every((item) => state.items.includes(item));
    if (key === 'lacks') return want.every((item) => !state.items.includes(item));
    if (key === 'done') return want.every((id) => state.done.includes(id));
    if (key === 'undone') return want.every((id) => !state.done.includes(id));
    if (key === 'skipped') return want.every((id) => state.skipped?.includes(id));
    return list(want).includes(state.things[key]);
  });
}

/** The rules of one story as pure functions over a plain state. The data must pass checkStory. */
export function createStory(data) {
  const steps = Object.entries(data.steps);

  /** The beginning; `before` is the state in which the part before this one ended, and `carry` names what comes along. */
  const start = (before = null) => {
    const things = { ...data.start.things };
    const items = new Set(data.start.items ?? []);
    for (const name of (before && data.start.carry) ?? []) {
      if (data.items.includes(name)) items[before.items.includes(name) ? 'add' : 'delete'](name);
      else if (data.things[name].includes(before.things[name])) things[name] = before.things[name];
    }
    return { place: data.start.place, things, items: [...items], done: [] };
  };
  const isOpen = (state, id, step) => (step.at === undefined || list(step.at).includes(state.place))
    && !(isOnce(step) && state.done.includes(id))
    && holds(state, step.when);
  // `say` tells the replies of a conversation apart, so it has to match exactly as well.
  const stepsFor = (state, action) => steps
    .filter(([id, step]) => actionsOf(step.do).some((one) => ACTION.every((key) => one[key] === action[key]))
      && (!action.with || state.items.includes(action.with)) && isOpen(state, id, step))
    .map(([id]) => id);

  function perform(state, action) {
    const [id] = stepsFor(state, action);
    if (id === undefined) return null;
    const { then = {} } = data.steps[id];
    const { gain = [], lose = [], go: place = state.place, ...changes } = then;
    const items = [...new Set([...state.items, ...gain])].filter((item) => !lose.includes(item));
    const done = state.done.includes(id) ? [...state.done] : [...state.done, id];
    return { state: { ...state, place, things: { ...state.things, ...changes }, items, done }, step: id };
  }

  // Of several steps that fit one action only the first can ever happen, so only that one is open.
  const auto = (state) => steps.find(([id, step]) => step.do.auto && isOpen(state, id, step))?.[0] ?? null;
  const actions = (state) => steps
    .filter(([, step]) => Boolean(step.do.auto) === (auto(state) !== null))
    .filter(([id, step]) => isOpen(state, id, step))
    .map(([id, step]) => ({ step: id, do: actionsOf(step.do).find((one) => stepsFor(state, one)[0] === id) }))
    .filter((action) => action.do);

  const exits = (state) => Object.entries(data.places[state.place].exits ?? {})
    .filter(([, exit]) => holds(state, exit.when))
    .map(([place]) => place);
  const go = (state, place) => (exits(state).includes(place) ? { ...state, things: { ...state.things }, items: [...state.items], done: [...state.done], place } : null);

  /** The places on the shortest way to another one, or null when it cannot be reached now. */
  function route(state, target) {
    const ways = new Map([[state.place, []]]);
    for (const [place, way] of ways) {
      if (place === target) return way;
      for (const next of exits({ ...state, place })) if (!ways.has(next)) ways.set(next, [...way, next]);
    }
    return null;
  }

  return { start, auto, route, holds, isEnd: (state) => holds(state, data.end), stepsFor, perform, actions, exits, go };
}
