/** A story as a puzzle dependency chart: one node per step, a line where one step needs what another brings about. */
const list = (value) => [value].flat();

export const SIZE = { width: 202, height: 108, edgeWidth: 84, edgeHeight: 56, corridor: 14, gap: 18, between: 44, pad: 22 };

/** Steps that change nothing and that nothing asks for. */
export function remarksOf(data) {
  const conditions = [data.end, ...Object.values(data.steps).map((step) => step.when), ...Object.values(data.places).flatMap((place) => Object.values(place.exits ?? {}).map((exit) => exit.when))];
  const named = new Set([...(data.order ?? []).flat(), ...conditions.flatMap((condition) => [...(condition?.done ?? []), ...(condition?.undone ?? [])])]);
  return new Set(Object.entries(data.steps).filter(([id, step]) => !step.then && !step.required && !step.once && !named.has(id)).map(([id]) => id));
}

/** For each demand that the start does not already meet, the steps that can meet it. */
function needsOf(data) {
  const steps = Object.entries(data.steps);
  const startItems = data.start.items ?? [];
  const providers = (test) => steps.filter(([, step]) => test(step.then ?? {})).map(([id]) => id);
  const ofCondition = (condition = {}) => Object.entries(condition).flatMap(([key, want]) => {
    if (key === 'has') return want.filter((item) => !startItems.includes(item)).map((item) => providers((then) => then.gain?.includes(item)));
    if (key === 'lacks') return want.filter((item) => startItems.includes(item)).map((item) => providers((then) => then.lose?.includes(item)));
    if (key === 'done') return want.map((id) => [id]);
    if (key === 'undone' || list(want).includes(data.start.things[key])) return [];
    return [providers((then) => list(want).includes(then[key]))];
  });

  // What has to happen before a place can be entered at all, along the shortest way there.
  const way = new Map([[data.start.place, []]]);
  const exitsOf = (place) => Object.entries(data.places[place].exits ?? {});
  const spread = (queue, gated) => {
    for (const from of queue) {
      for (const [to, exit] of exitsOf(from)) {
        const needs = ofCondition(exit.when);
        if (way.has(to) || (!gated && needs.length)) continue;
        way.set(to, [...way.get(from), ...needs]);
        queue.push(to);
      }
    }
  };
  spread([data.start.place], false);
  spread([...way.keys()], true);
  for (const [, step] of steps) {
    const to = step.then?.go;
    if (to !== undefined && !way.has(to)) way.set(to, []);
  }
  const ofPlaces = (places) => {
    const ways = places.map((place) => way.get(place) ?? []);
    if (ways.some((needs) => !needs.length)) return [];
    return ways.length === 1 ? ways[0] : [ways.flat(2)];
  };

  const needs = (id) => {
    if (id === 'end') return ofCondition(data.end);
    const step = data.steps[id];
    // One of several items is enough, so none of them is drawn as a need.
    const item = [step.do.with ?? []].flat();
    const withItem = item.length === 1 && !step.when?.has?.includes(item[0]) ? { has: item } : {};
    return [...ofCondition(step.when), ...ofCondition(withItem)];
  };
  const toEnter = (id) => (id === 'end' || data.steps[id].at === undefined ? [] : ofPlaces(list(data.steps[id].at)));
  return { needs, toEnter };
}

function linksOf(data, ids) {
  const { needs, toEnter } = needsOf(data);
  const links = new Map();
  const add = (from, to, kind, entry = false) => {
    const key = JSON.stringify([from, to, kind === 'order']);
    if (from !== to && links.get(key)?.kind !== 'need') links.set(key, { from, to, kind, entry });
  };
  for (const to of [...ids, 'end']) {
    for (const [groups, entry] of [[needs(to), false], [toEnter(to), true]]) {
      for (const from of groups) {
        const shown = from.filter((id) => id !== to && ids.includes(id));
        shown.forEach((id) => add(id, to, shown.length > 1 ? 'any' : 'need', entry));
      }
    }
    if (to !== 'end' && ![...links.values()].some((link) => link.to === to)) add('start', to, 'need');
  }
  for (const [before, after] of data.order ?? []) {
    if (ids.includes(before) && ids.includes(after)) add(before, after, 'order');
  }
  // A line for merely getting to the place is left out where a longer chain says the same.
  const all = [...links.values()];
  const reaches = (from, to, skip, seen = new Set()) => all.some((link) => link !== skip && link.kind === 'need' && link.from === from
    && (link.to === to || (!seen.has(link.to) && seen.add(link.to) && reaches(link.to, to, skip, seen))));
  return all.filter((link) => !link.entry || !reaches(link.from, link.to, link));
}

/** Columns by the longest chain; a line that would close a circle is set aside as `back`. */
function columnsOf(nodes, links) {
  const seen = new Map();
  const sorted = [];
  const visit = (id) => {
    seen.set(id, 'open');
    for (const link of links.filter((one) => one.from === id)) {
      if (seen.get(link.to) === 'open') link.back = true;
      else if (!seen.has(link.to)) visit(link.to);
    }
    seen.set(id, 'done');
    sorted.unshift(id);
  };
  nodes.forEach((id) => { if (!seen.has(id)) visit(id); });
  const column = new Map(nodes.map((id) => [id, id === 'start' ? 0 : 1]));
  for (const id of sorted) {
    for (const link of links) if (link.from === id && !link.back) column.set(link.to, Math.max(column.get(link.to), column.get(id) + 1));
  }
  column.set('end', Math.max(1, ...[...column].filter(([id]) => id !== 'end').map(([, value]) => value + 1)));
  return column;
}

function crossings(columns, segments) {
  let count = 0;
  for (let at = 0; at < columns.length - 1; at += 1) {
    const here = segments.filter(([from]) => from.col === at).map(([from, to]) => [columns[at].indexOf(from), columns[at + 1].indexOf(to)]);
    here.forEach(([a, b], i) => here.slice(i + 1).forEach(([c, d]) => { if ((a - c) * (b - d) < 0) count += 1; }));
  }
  return count;
}

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Orders each column by the middle of its neighbours and keeps the order with the fewest crossings. */
function untangle(columns, segments) {
  let best = columns.map((column) => [...column]);
  let fewest = crossings(columns, segments);
  for (let round = 0; round < 12; round += 1) {
    const forward = round % 2 === 0;
    for (let i = 1; i < columns.length; i += 1) {
      const at = forward ? i : columns.length - 1 - i;
      const other = columns[forward ? at - 1 : at + 1];
      const weight = new Map(columns[at].map((node, position) => {
        const places = segments.filter((pair) => pair[forward ? 1 : 0] === node).map((pair) => other.indexOf(pair[forward ? 0 : 1]));
        return [node, places.length ? mean(places) : position];
      }));
      columns[at].sort((a, b) => weight.get(a) - weight.get(b));
    }
    const count = crossings(columns, segments);
    if (count < fewest) { fewest = count; best = columns.map((column) => [...column]); }
  }
  return best;
}

/** Vertical places: each node near its neighbours, without overlap and without changing the order. */
function settle(columns, segments) {
  const apart = (a, b) => (a.h + b.h) / 2 + (a.dummy && b.dummy ? 4 : SIZE.gap);
  for (const column of columns) column.forEach((node, i) => { node.cy = i ? column[i - 1].cy + apart(column[i - 1], node) : 0; });
  for (let round = 0; round < 20; round += 1) {
    for (const column of round % 2 ? [...columns].reverse() : columns) {
      const want = column.map((node) => {
        const near = segments.filter((pair) => pair.includes(node)).map(([from, to]) => (from === node ? to : from).cy);
        return near.length ? mean(near) : node.cy;
      });
      const down = [...want];
      const up = [...want];
      for (let i = 1; i < column.length; i += 1) down[i] = Math.max(want[i], down[i - 1] + apart(column[i - 1], column[i]));
      for (let i = column.length - 2; i >= 0; i -= 1) up[i] = Math.min(want[i], up[i + 1] - apart(column[i], column[i + 1]));
      column.forEach((node, i) => { node.cy = (down[i] + up[i]) / 2; });
    }
  }
}

const bend = ([x1, y1], [x2, y2]) => `C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`;

/** `remarks` shows all of them; `keep` shows single ones. */
export function chart(data, { remarks = false, keep = [] } = {}) {
  const quiet = remarksOf(data);
  const ids = Object.keys(data.steps).filter((id) => remarks || !quiet.has(id) || keep.includes(id));
  const links = linksOf(data, ids);
  const column = columnsOf(['start', ...ids, 'end'], links);
  const nodes = [...column].map(([id, col]) => {
    const edge = id === 'start' || id === 'end';
    return { id, col, kind: edge ? id : 'step', remark: quiet.has(id), w: edge ? SIZE.edgeWidth : SIZE.width, h: edge ? SIZE.edgeHeight : SIZE.height };
  });
  const byId = new Map(nodes.map((node) => [node.id, node]));
  let columns = Array.from({ length: column.get('end') + 1 }, (_, col) => nodes.filter((node) => node.col === col));

  // Long lines get a free corridor in every column they pass; lines from one step share it.
  const corridors = new Map();
  const segments = [];
  const joined = new Set();
  for (const link of links.filter((one) => !one.back)) {
    link.through = [byId.get(link.from)];
    for (let col = byId.get(link.from).col + 1; col < byId.get(link.to).col; col += 1) {
      const key = `${col} ${link.from}`;
      if (!corridors.has(key)) {
        corridors.set(key, { dummy: true, col, h: SIZE.corridor, w: SIZE.width });
        columns[col].push(corridors.get(key));
      }
      link.through.push(corridors.get(key));
    }
    link.through.push(byId.get(link.to));
    link.through.slice(1).forEach((to, i) => {
      const from = link.through[i];
      const key = `${from.col} ${from.id ?? link.from} ${to.id ?? link.from}`;
      if (!joined.has(key)) { joined.add(key); segments.push([from, to]); }
    });
  }
  columns = untangle(columns, segments);
  settle(columns, segments);

  const all = columns.flat();
  const top = Math.min(...all.map((node) => node.cy - node.h / 2));
  // The first and last column hold only the narrow start and end.
  const left = (col) => SIZE.pad + (col ? SIZE.edgeWidth + SIZE.between + (col - 1) * (SIZE.width + SIZE.between) : 0);
  for (const node of all) {
    node.cy += SIZE.pad - top;
    node.x = left(node.col);
    if (node.dummy) node.w = SIZE.width;
    node.y = node.cy - node.h / 2;
  }
  let height = Math.max(...all.map((node) => node.y + node.h)) + SIZE.pad;
  const width = left(columns.length - 1) + SIZE.edgeWidth + SIZE.pad;

  const edges = links.map((link) => {
    const from = byId.get(link.from);
    const to = byId.get(link.to);
    const shift = link.kind === 'order' ? 22 : 0;
    const begin = [from.x + from.w, from.cy + shift];
    const end = [to.x, to.cy + shift];
    if (link.back) {
      const low = Math.max(from.y + from.h, to.y + to.h) + 34;
      height = Math.max(height, low + SIZE.pad);
      return { ...link, path: `M${begin} C${begin[0] + 70},${low} ${end[0] - 70},${low} ${end}`, mid: [(begin[0] + end[0]) / 2, low - 10] };
    }
    let at = begin;
    let path = `M${begin}`;
    for (const node of link.through.slice(1, -1)) {
      path += ` ${bend(at, [node.x, node.cy + shift / 4])} L${node.x + node.w},${node.cy + shift / 4}`;
      at = [node.x + node.w, node.cy + shift / 4];
    }
    path += ` ${bend(at, end)}`;
    return { from: link.from, to: link.to, kind: link.kind, path, mid: [(at[0] + end[0]) / 2, (at[1] + end[1]) / 2] };
  });
  return { nodes, edges, columns: columns.map((col) => col.filter((node) => !node.dummy).map((node) => node.id)), width, height };
}
