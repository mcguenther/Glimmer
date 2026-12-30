import { ACTION, RESERVED, VERBS, actionsOf, createStory, isOnce } from './story.js';

const list = (value) => [value].flat();
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isName = (value) => typeof value === 'string' && value !== '';
const isNames = (value) => Array.isArray(value) && value.every(isName) && new Set(value).size === value.length;

/** Unknown names and malformed parts; nothing else can be trusted while there are any. */
function brokenLinks(data) {
  const found = [];
  const report = (subject, problem, value) => found.push({ kind: 'broken-link', level: 'error', subject, detail: { problem, value } });
  if (!isObject(data)) return report('story', 'malformed', 'story'), found;
  const part = (key) => (isObject(data[key]) ? data[key] : (report(key, 'malformed', key), {}));
  const places = part('places');
  const things = part('things');
  const steps = part('steps');
  const start = part('start');
  const items = isNames(data.items) ? data.items : (report('items', 'malformed', 'items'), []);

  // What is not a name at all must not be used as a key or put into a sentence.
  const known = (subject, type, name, ok) => {
    if (!isName(name)) report(subject, 'malformed', type);
    else if (!ok()) report(subject, `unknown-${type}`, name);
  };
  const place = (subject, name) => known(subject, 'place', name, () => Object.hasOwn(places, name));
  const item = (subject, name) => known(subject, 'item', name, () => items.includes(name));
  const step = (subject, name) => known(subject, 'step', name, () => Object.hasOwn(steps, name));
  const state = (subject, thing, name) => {
    if (!Object.hasOwn(things, thing)) report(subject, 'unknown-thing', thing);
    else if (!isName(name)) report(subject, 'malformed', thing);
    else if (!(Array.isArray(things[thing]) && things[thing].includes(name))) report(subject, 'unknown-state', `${thing}: ${name}`);
  };
  const each = (subject, value, key, check) => {
    if (isNames(value)) value.forEach((name) => check(subject, name));
    else report(subject, 'malformed', key);
  };
  const condition = (subject, value, key) => {
    if (value === undefined) return;
    if (!isObject(value)) return report(subject, 'malformed', key);
    for (const [name, want] of Object.entries(value)) {
      if (name === 'has' || name === 'lacks') each(subject, want, name, item);
      else if (name === 'done' || name === 'undone') each(subject, want, name, step);
      else if (RESERVED.includes(name) || (Array.isArray(want) && !want.length)) report(subject, 'malformed', name);
      else list(want).forEach((wanted) => state(subject, name, wanted));
    }
  };

  for (const [name, states] of Object.entries(things)) {
    if (RESERVED.includes(name)) report(name, 'reserved-name', name);
    if (!isNames(states) || !states.length) report(name, 'malformed', 'states');
  }
  for (const name of items) if (RESERVED.includes(name)) report(name, 'reserved-name', name);

  place('start', start.place);
  if (!isObject(start.things)) report('start', 'malformed', 'things');
  else {
    for (const [thing, name] of Object.entries(start.things)) state('start', thing, name);
    for (const thing of Object.keys(things)) if (!Object.hasOwn(start.things, thing)) report('start', 'missing-state', thing);
  }
  each('start', start.items ?? [], 'items', item);
  each('start', start.carry ?? [], 'carry', (subject, name) => { if (!Object.hasOwn(things, name)) item(subject, name); });

  for (const [name, value] of Object.entries(places)) {
    if (!isObject(value) || (value.exits !== undefined && !isObject(value.exits))) { report(name, 'malformed', 'exits'); continue; }
    for (const [to, exit] of Object.entries(value.exits ?? {})) {
      place(name, to);
      if (isObject(exit)) condition(name, exit.when, 'when');
      else report(name, 'malformed', 'exits');
    }
  }

  for (const [id, value] of Object.entries(steps)) {
    if (!isObject(value)) { report(id, 'malformed', 'step'); continue; }
    for (const key of Object.keys(value)) if (!['do', 'at', 'when', 'then', 'once', 'required'].includes(key)) report(id, 'unknown-key', key);
    for (const key of ['once', 'required']) if (value[key] !== undefined && typeof value[key] !== 'boolean') report(id, 'malformed', key);
    const action = isObject(value.do) ? value.do : {};
    const verbs = Object.keys(action).filter((key) => key !== 'with' && key !== 'say');
    if (verbs[0] === 'auto') {
      if (Object.keys(action).length !== 1 || action.auto !== true) report(id, 'malformed', 'do');
    } else if (verbs.length !== 1 || !VERBS.includes(verbs[0]) || !(isName(action[verbs[0]]) || (isNames(action[verbs[0]]) && action[verbs[0]].length > 1)) || ('with' in action && (verbs[0] !== 'use' || !list(action.with).length))
      || ('say' in action && (verbs[0] !== 'talk' || !isName(action.say)))) report(id, 'malformed', 'do');
    else if ('with' in action) list(action.with).forEach((name) => item(id, name));
    if (value.at !== undefined) {
      if (Array.isArray(value.at) && !value.at.length) report(id, 'malformed', 'at');
      else list(value.at).forEach((name) => place(id, name));
    }
    condition(id, value.when, 'when');
    if (value.then === undefined) continue;
    if (!isObject(value.then)) { report(id, 'malformed', 'then'); continue; }
    for (const [key, to] of Object.entries(value.then)) {
      if (key === 'gain' || key === 'lose') each(id, to, key, item);
      else if (key === 'go') place(id, to);
      else if (RESERVED.includes(key)) report(id, 'malformed', key);
      else state(id, key, to);
    }
  }

  const order = data.order ?? [];
  if (!Array.isArray(order)) report('order', 'malformed', 'order');
  else {
    for (const pair of order) {
      if (Array.isArray(pair) && pair.length === 2) pair.forEach((id) => step('order', id));
      else report('order', 'malformed', 'order');
    }
  }
  if (!isObject(data.end) || !Object.keys(data.end).length) report('end', 'malformed', 'end');
  else condition('end', data.end, 'end');
  return found;
}

/**
 * The story as numbers: a state is [place, a state per thing, bits of items, bits of the steps worth remembering].
 * The rules are those of story.js, only fast enough to visit every state. Where the figure can walk to and fro nothing
 * depends on where exactly it stands, so all these places count as one: `settle` moves it to the first of them.
 */
function compile(data) {
  const places = Object.keys(data.places);
  const things = Object.keys(data.things);
  const ids = Object.keys(data.steps);
  const steps = ids.map((id) => data.steps[id]);
  const conditions = [data.end, ...steps.map((step) => step.when), ...places.flatMap((name) => Object.values(data.places[name].exits ?? {}).map((exit) => exit.when))];
  const named = new Set([...(data.order ?? []).flat(), ...conditions.flatMap((condition) => [...(condition?.done ?? []), ...(condition?.undone ?? [])])]);
  // Steps that only talk and that nothing asks about: whether they have happened makes no difference.
  const idle = ids.map((id) => !data.steps[id].then && !data.steps[id].required && !named.has(id));
  const remembered = ids.filter((id, i) => named.has(id) || (isOnce(data.steps[id]) && !idle[i]));
  const itemsAt = 1 + things.length;
  const doneAt = itemsAt + Math.ceil(data.items.length / 16);
  const length = doneAt + Math.ceil(remembered.length / 16);
  const bit = (offset, index) => [offset + (index >> 4), 1 << (index & 15)];
  const itemBit = (item) => bit(itemsAt, data.items.indexOf(item));
  const doneBit = (id) => bit(doneAt, remembered.indexOf(id));
  const thingAt = (thing) => 1 + things.indexOf(thing);
  const stateOf = (thing, name) => data.things[thing].indexOf(name);

  // A part is one demand of a condition; `need` says which, for the findings.
  const flag = ([at, mask], set, need) => ({ need, test: (state) => ((state[at] & mask) !== 0) === set });
  const inPlaces = (names) => {
    const allowed = names.map((name) => places.indexOf(name));
    return { need: { need: 'at', places: names }, test: (state) => allowed.includes(state[0]) };
  };
  const parts = (condition = {}) => Object.entries(condition).flatMap(([key, want]) => {
    if (key === 'has' || key === 'lacks') return want.map((item) => flag(itemBit(item), key === 'has', { need: key, item }));
    if (key === 'done' || key === 'undone') return want.map((id) => flag(doneBit(id), key === 'done', { need: key, step: id }));
    const at = thingAt(key);
    const allowed = list(want).map((name) => stateOf(key, name));
    return [{ need: { need: 'thing', thing: key, states: list(want) }, test: (state) => allowed.includes(state[at]) }];
  });
  const all = (demands) => (state) => demands.every((demand) => demand.test(state));

  // Per place, the steps that share one action.
  const groups = places.map(() => new Map());
  const autos = places.map(() => []);
  const compiled = steps.map((step, index) => {
    const id = ids[index];
    const demands = parts(step.when);
    if (step.at !== undefined) demands.push(inPlaces(list(step.at)));
    const free = all(isOnce(step) && !idle[index] ? [...demands, flag(doneBit(id), false)] : demands);
    const { gain = [], lose = [], go, ...changes } = step.then ?? {};
    const sets = Object.entries(changes).map(([thing, name]) => [thingAt(thing), stateOf(thing, name)]);
    if (go !== undefined) sets.push([0, places.indexOf(go)]);
    const on = gain.map(itemBit);
    if (remembered.includes(id)) on.push(doneBit(id));
    const off = lose.map(itemBit);
    const apply = (state) => {
      const next = state.slice();
      for (const [at, value] of sets) next[at] = value;
      for (const [at, mask] of on) next[at] |= mask;
      for (const [at, mask] of off) next[at] &= ~mask;
      return next;
    };
    for (const name of step.at === undefined ? places : list(step.at)) {
      const place = places.indexOf(name);
      if (step.do.auto) { autos[place].push(index); continue; }
      for (const action of actionsOf(step.do)) {
        const key = JSON.stringify(ACTION.map((part) => action[part]));
        const held = action.with && flag(itemBit(action.with), true);
        const open = held ? (state) => held.test(state) && free(state) : free;
        if (!groups[place].has(key)) groups[place].set(key, []);
        groups[place].get(key).push({ index, open });
      }
    }
    if (step.do.with) {
      const items = list(step.do.with).map((name) => flag(itemBit(name), true));
      demands.push({ need: { need: 'has', item: list(step.do.with).join(' or ') }, test: (state) => items.some((one) => one.test(state)) });
    }
    return { demands, open: free, apply };
  });

  const exits = places.map(() => []);
  const moves = ids.map((id) => ({ step: id }));
  places.forEach((from, place) => {
    for (const [to, exit] of Object.entries(data.places[from].exits ?? {})) {
      const target = places.indexOf(to);
      exits[place].push({ label: moves.length, demands: parts(exit.when), open: all(parts(exit.when)), to: target });
      moves.push({ go: to, from });
    }
  });

  // What is carried over from the part before may come in any state.
  const plain = (data.start.carry ?? []).reduce((all, name) => all.flatMap((one) => (data.items.includes(name)
    ? [[...one.items], one.items.includes(name) ? one.items.filter((item) => item !== name) : [...one.items, name]].map((items) => ({ ...one, items }))
    : data.things[name].map((state) => ({ ...one, things: { ...one.things, [name]: state } })))), [createStory(data).start()]);
  const encode = ({ place, things: states, items }) => {
    const state = new Array(length).fill(0);
    state[0] = places.indexOf(place);
    for (const thing of things) state[thingAt(thing)] = stateOf(thing, states[thing]);
    for (const [at, mask] of items.map(itemBit)) state[at] |= mask;
    return state;
  };

  const inPlace = (state, place) => {
    if (state[0] === place) return state;
    const next = state.slice();
    next[0] = place;
    return next;
  };
  const openAutos = (state, place) => (autos[place].length ? autos[place].filter((step) => compiled[step].open(inPlace(state, place))) : []);
  /** The step that happens by itself in a place, or undefined. Until it has happened nobody leaves. */
  const autoAt = (state, place) => openAutos(state, place).find((step) => !idle[step]);
  const idleAt = (state, place) => openAutos(state, place).filter((step) => idle[step]);
  /**
   * The places the figure can walk to without anything happening, the ways that lead somewhere else for good, and the
   * place that stands for all from which one can come back. It depends only on which ways are open and where something
   * would happen by itself, so it is worked out once for each such case.
   */
  const conditional = places.flatMap((_, place) => exits[place].filter((exit) => exit.demands.length));
  const known = new Map();
  function surroundings(state) {
    let key = state[0];
    let busy = '';
    for (const exit of conditional) key = key * 2 + (exit.open(state) ? 1 : 0);
    autos.forEach((list, place) => { if (list.length) busy += autoAt(state, place) === undefined ? 0 : 1; });
    key = `${key}/${busy}`;
    if (!known.has(key)) {
      const from = (start) => {
        const near = new Set([start]);
        const ways = [];
        for (const place of near) {
          for (const exit of exits[place]) {
            if (!exit.open(state)) continue;
            if (autoAt(state, exit.to) === undefined) near.add(exit.to);
            ways.push({ label: exit.label, to: exit.to });
          }
        }
        return { near: [...near], ways };
      };
      const here = from(state[0]);
      const home = autoAt(state, state[0]) !== undefined ? state[0]
        : Math.min(...here.near.filter((place) => place === state[0] || from(place).near.includes(state[0])));
      known.set(key, { ...here, home });
    }
    return known.get(key);
  }
  const settle = (state) => inPlace(state, surroundings(state).home);

  return {
    places, things, ids, steps: compiled, moves, starts: plain, encoded: plain.map(encode).map(settle), isEnd: all(parts(data.end)), thingAt, stateOf, itemBit,
    actionsAt: (place) => groups[place].values(), autoAt, idleAt, surroundings, settle, inPlace,
  };
}

/**
 * Every state, breadth first, so the way to a state found earlier is never longer. A label is a step's index, or
 * higher for an exit; the edges of state n are those from first[n] up to first[n + 1].
 */
function explore(story, limit) {
  const index = new Map();
  const states = [];
  story.encoded.forEach((state) => {
    const key = String.fromCharCode(...state);
    if (!index.has(key)) index.set(key, states.push(state) - 1);
  });
  const starts = states.length;
  const parent = states.map(() => -1);
  const via = states.map(() => -1);
  const first = [0];
  const to = [];
  const labels = [];
  const ends = [];
  const performed = new Set();
  const visited = new Set();
  const ambiguous = new Map();
  // Edges that change nothing only matter where an order asks whether the step can happen at all.
  const watched = new Set(story.watched);
  let complete = true;

  for (let from = 0; from < states.length; from += 1) {
    const state = states[from];
    const follow = (label, next) => {
      const key = String.fromCharCode(...next);
      let target = index.get(key);
      if (target === undefined) {
        if (states.length >= limit) { complete = false; return; }
        target = states.push(next) - 1;
        index.set(key, target);
        parent.push(from);
        via.push(label);
      }
      if (target === from && !watched.has(label)) return;
      to.push(target);
      labels.push(label);
    };
    ends.push(story.isEnd(state));
    const auto = ends[from] ? undefined : story.autoAt(state, state[0]);
    if (auto !== undefined) {
      visited.add(state[0]);
      performed.add(auto);
      follow(auto, story.settle(story.steps[auto].apply(state)));
    } else if (!ends[from]) {
      const { near, ways } = story.surroundings(state);
      for (const place of near) {
        visited.add(place);
        const here = story.inPlace(state, place);
        story.idleAt(here, place).forEach((step) => performed.add(step));
        for (const action of story.actionsAt(place)) {
          const steps = action.filter(({ open }) => open(here)).map(({ index }) => index);
          if (!steps.length) continue;
          if (steps.length > 1 && !ambiguous.has(String(steps))) ambiguous.set(String(steps), { steps, at: from });
          performed.add(steps[0]);
          follow(steps[0], story.settle(story.steps[steps[0]].apply(here)));
        }
      }
      for (const way of ways) {
        const there = story.settle(story.inPlace(state, way.to));
        if (there[0] !== state[0]) follow(way.label, there);
      }
    } else visited.add(state[0]);
    first.push(to.length);
  }
  return { states, starts, parent, via, first, to, labels, ends, performed, visited, ambiguous: [...ambiguous.values()], complete };
}

/** The labels on the way to a state, after the number of the start it begins with. */
function routeTo(parent, via, state) {
  const route = [];
  let at = state;
  for (; parent[at] >= 0; at = parent[at]) route.push(via[at]);
  return [at, ...route.reverse()];
}

/** The shortest way that never takes `blocked` and ends with an edge that `goal` accepts, like `routeTo`, or null. */
function search({ starts, first, to, labels, ends }, blocked, goal) {
  const queue = Array.from({ length: starts }, (_, i) => i);
  const parent = new Map(queue.map((i) => [i, -1]));
  const via = [];
  for (const i of queue) if (goal(ends[i], -1)) return [i];
  for (const from of queue) {
    for (let edge = first[from]; edge < first[from + 1]; edge += 1) {
      const label = labels[edge];
      if (label === blocked) continue;
      const target = to[edge];
      if (goal(ends[target], label)) {
        const route = [label];
        let at = from;
        for (; parent.get(at) >= 0; at = parent.get(at)) route.push(via[at]);
        return [at, ...route.reverse()];
      }
      if (parent.has(target)) continue;
      parent.set(target, from);
      via[target] = label;
      queue.push(target);
    }
  }
  return null;
}

/** For every state whether the end can still be reached from it. */
function winnableStates({ states, first, to, ends }) {
  const before = states.map(() => []);
  for (let from = 0; from < states.length; from += 1) {
    for (let edge = first[from]; edge < first[from + 1]; edge += 1) before[to[edge]].push(from);
  }
  const winnable = ends.slice();
  const queue = [...states.keys()].filter((state) => ends[state]);
  for (const state of queue) {
    for (const from of before[state]) {
      if (winnable[from]) continue;
      winnable[from] = true;
      queue.push(from);
    }
  }
  return winnable;
}

/** What no condition asks for. */
function useless(data) {
  const conditions = [
    data.end,
    ...Object.values(data.steps).map((step) => step.when ?? {}),
    ...Object.values(data.places).flatMap((place) => Object.values(place.exits ?? {}).map((exit) => exit.when ?? {})),
  ];
  const needed = new Set([
    ...Object.values(data.steps).flatMap((step) => step.do.with ?? []),
    ...conditions.flatMap((condition) => [...(condition.has ?? []), ...(condition.lacks ?? [])]),
  ]);
  const hint = (subject, detail) => ({ kind: 'useless', level: 'hint', subject, detail });
  const found = data.items.filter((item) => !needed.has(item)).map((item) => hint(item, { type: 'item' }));
  // A state nobody asks for is normal, such as a lid that stays open. A thing nobody asks about at all is not.
  const asked = new Set(conditions.flatMap(Object.keys));
  for (const thing of Object.keys(data.things)) if (!asked.has(thing)) found.push(hint(thing, { type: 'thing' }));
  return found;
}

/**
 * Plays every possible order of a story and reports what can go wrong. `complete: false` means the limit was hit:
 * then only findings proven by a route are listed, and no finding does not mean that all is well. `needed` lists the steps
 * that every way to the end contains.
 */
export function checkStory(data, { limit = 200000 } = {}) {
  const broken = brokenLinks(data);
  if (broken.length) return { complete: true, states: 0, findings: broken, needed: [] };

  const story = compile(data);
  const number = (id) => story.ids.indexOf(id);
  const order = data.order ?? [];
  story.watched = order.map(([, second]) => number(second));
  const graph = explore(story, limit);
  const { states, complete } = graph;
  const rules = createStory(data);
  /** A route in words, with the ways in between that the search takes for granted. */
  const named = ([start, ...labels]) => {
    let state = story.starts[story.encoded.findIndex((one) => String(one) === String(states[start]))];
    const moves = [];
    const walk = (place) => {
      for (const go of rules.route(state, place) ?? []) {
        moves.push({ go });
        state = { ...state, place: go };
      }
    };
    for (const label of labels) {
      const { step, go } = story.moves[label];
      if (step === undefined) { walk(go); continue; }
      const { at, do: action } = data.steps[step];
      const near = list(at ?? state.place).map((place) => [place, rules.route(state, place)]).filter(([, way]) => way);
      if (near.length) walk(near.sort((a, b) => a[1].length - b[1].length)[0][0]);
      moves.push({ step });
      state = actionsOf(action).map((one) => rules.perform(state, one)).find((result) => result?.step === step)?.state ?? state;
    }
    return moves;
  };
  const findings = [];
  const error = (kind, subject, extra) => findings.push({ kind, level: 'error', subject, ...extra });

  for (const { steps, at } of graph.ambiguous) {
    const ids = steps.map((step) => story.ids[step]);
    error('ambiguous', ids[0], { detail: { steps: ids, do: data.steps[ids[0]].do }, route: named(routeTo(graph.parent, graph.via, at)) });
  }
  for (const [id, step] of Object.entries(data.steps)) {
    if (!step.required) continue;
    const route = search(graph, number(id), (isEnd) => isEnd);
    if (route) error('skipped', id, { route: named(route) });
  }
  for (const [before, after] of order) {
    const route = search(graph, number(before), (isEnd, label) => label === number(after));
    if (route) error('wrong-order', after, { detail: { first: before }, route: named(route) });
  }

  if (complete) {
    const reached = (test) => states.some(test);
    story.steps.forEach(({ demands }, step) => {
      if (graph.performed.has(step)) return;
      const never = demands.filter((demand) => (demand.need.places ? !demand.need.places.some((name) => graph.visited.has(story.places.indexOf(name))) : !reached(demand.test))).map((demand) => demand.need);
      error('unreachable', story.ids[step], { detail: { type: 'step', ...(never.length && { never }) } });
    });
    for (const [thing, names] of Object.entries(data.things)) {
      for (const state of names) {
        if (!reached((vector) => vector[story.thingAt(thing)] === story.stateOf(thing, state))) error('unreachable', thing, { detail: { type: 'state', state } });
      }
    }
    for (const item of data.items) {
      const [at, mask] = story.itemBit(item);
      if (!reached((vector) => vector[at] & mask)) error('unreachable', item, { detail: { type: 'item' } });
    }
    story.places.forEach((place, i) => {
      if (!graph.visited.has(i)) error('unreachable', place, { detail: { type: 'place' } });
    });

    const winnable = winnableStates(graph);
    if (winnable.slice(0, graph.starts).includes(false)) error('unreachable', 'end', { detail: { type: 'end' } });
    else {
      const lost = new Set();
      for (let from = 0; from < states.length; from += 1) {
        if (!winnable[from]) continue;
        for (let edge = graph.first[from]; edge < graph.first[from + 1]; edge += 1) {
          const label = graph.labels[edge];
          if (winnable[graph.to[edge]] || lost.has(label)) continue;
          lost.add(label);
          const move = story.moves[label];
          error('dead-end', move.step ?? move.go, {
            detail: move.step === undefined ? { type: 'exit', from: move.from } : { type: 'step' },
            route: named([...routeTo(graph.parent, graph.via, from), label]),
          });
        }
      }
    }
  }
  findings.push(...useless(data).filter(({ subject }) => !data.start.carry?.includes(subject)));
  // A step the end cannot do without, whether or not the author marked it as required. Takes a while, so only on demand.
  let needed = null;
  return {
    complete, states: states.length, findings,
    get needed() {
      needed ??= complete ? story.ids.filter((id) => graph.performed.has(number(id)) && !search(graph, number(id), (isEnd) => isEnd)) : [];
      return needed;
    },
  };
}

const demand = (part) => {
  if (part.need === 'at') return `being at ${part.places.join(' or ')}`;
  if (part.need === 'thing') return `${part.thing} being ${part.states.join(' or ')}`;
  if (part.need === 'has') return `holding ${part.item}`;
  if (part.need === 'lacks') return `not holding ${part.item}`;
  return `${part.step} ${part.need === 'done' ? 'having happened' : 'not having happened'}`;
};

/** One English sentence for a finding, for the command line. */
export function describe({ kind, subject, detail = {} }) {
  if (kind === 'broken-link') return `${subject}: ${detail.problem.replace('-', ' ')} "${detail.value}".`;
  if (kind === 'ambiguous') return `One action fits several steps at once (${detail.steps.join(', ')}); only ${subject} ever happens then.`;
  if (kind === 'skipped') return `The end can be reached without the required step ${subject}.`;
  if (kind === 'wrong-order') return `${subject} can happen before ${detail.first}.`;
  if (kind === 'dead-end') {
    const move = detail.type === 'exit' ? `Going from ${detail.from} to ${subject}` : `The step ${subject}`;
    return `${move} can make the end unreachable.`;
  }
  if (kind === 'useless') {
    if (detail.type === 'item') return `No step ever needs the item ${subject}.`;
    return `Nothing depends on the thing ${subject}.`;
  }
  if (detail.type === 'end') return 'The end can never be reached.';
  if (detail.type === 'state') return `${subject} is never ${detail.state}.`;
  const never = detail.never ? ` (never possible: ${detail.never.map(demand).join(', ')})` : '';
  return `The ${detail.type} ${subject} is never reached${never}.`;
}
