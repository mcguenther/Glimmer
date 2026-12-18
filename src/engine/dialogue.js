/**
 * Choice dialogue: a small graph of nodes, independent of missions, Vue and the DOM.
 *
 * A dialogue is `{ speaker, start, anchors?, nodes }`. A node has a `line` and either numbered
 * `choices` (`{ label, response, next }`), a `next` node reached on explicit Continue, or nothing
 * (the end). A line is inline text per language (`{ en, de }`) or a reference to an existing
 * mission line (`{ lineId }`); `speaker` may be set on the dialogue, a node or a response.
 * `anchors` maps a speaker to a named place in the scene. A missing place means no anchor.
 */

/** The state of a fresh conversation. */
export function startDialogue(dialogue) {
  return { node: dialogue.start, reply: null };
}

function node(dialogue, state) {
  return dialogue.nodes[state.node] ?? null;
}

/** Choose reply `index` while choices are offered. Anything else leaves the state unchanged. */
export function chooseReply(dialogue, state, index) {
  const current = node(dialogue, state);
  if (state.reply !== null || !current?.choices?.[index]) return state;
  return { node: state.node, reply: index };
}

/** Continue after a reply or a line without choices. Only an explicit step may call this. */
export function advanceDialogue(dialogue, state) {
  const current = node(dialogue, state);
  if (!current) return state;
  if (state.reply !== null) return { node: current.choices[state.reply].next ?? state.node, reply: null };
  if (current.next && !current.choices?.length) return { node: current.next, reply: null };
  return state;
}

/**
 * What to show: `phase` is `choices`, `response` (a reply was chosen), `continue` or `end`.
 * `line` is the latest counterpart line with its speaker and anchor name.
 */
export function dialogueStep(dialogue, state) {
  const current = node(dialogue, state);
  if (!current) return null;
  const reply = state.reply === null ? null : current.choices[state.reply];
  const said = reply ? reply.response : current.line;
  const speaker = said.speaker ?? current.speaker ?? dialogue.speaker;
  const phase = reply ? 'response' : current.choices?.length ? 'choices' : current.next ? 'continue' : 'end';
  return {
    phase,
    reply,
    choices: phase === 'choices' ? current.choices : [],
    line: { speaker, lineId: said.lineId ?? null, text: said.lineId ? null : said, anchor: dialogue.anchors?.[speaker] ?? null },
  };
}

/** True once the conversation has reached its last line. */
export function dialogueEnded(dialogue, state) {
  return dialogueStep(dialogue, state)?.phase === 'end';
}

/**
 * Check a dialogue against the speakers and lines that exist. Returns a list of problems.
 * `lineSpeaker(lineId)` gives the speaker of an existing line or null when it is missing.
 */
export function checkDialogue(dialogue, { speakers, langs, lineSpeaker }) {
  const problems = [];
  const ids = Object.keys(dialogue.nodes ?? {});
  if (!dialogue.nodes?.[dialogue.start]) problems.push(`missing start ${dialogue.start}`);
  const checkLine = (where, line, speaker) => {
    if (!line) { problems.push(`${where}: missing line`); return; }
    const who = line.speaker ?? speaker;
    if (!speakers.includes(who)) problems.push(`${where}: unknown speaker ${who}`);
    if (line.lineId) {
      const actual = lineSpeaker(line.lineId);
      if (!actual) problems.push(`${where}: missing line ${line.lineId}`);
      else if (actual !== who) problems.push(`${where}: ${line.lineId} is spoken by ${actual}, not ${who}`);
    } else {
      for (const lang of langs) if (!line[lang]?.trim()) problems.push(`${where}: missing ${lang} text`);
    }
  };
  const reachable = new Set([dialogue.start]);
  for (const id of ids) {
    const entry = dialogue.nodes[id];
    const speaker = entry.speaker ?? dialogue.speaker;
    checkLine(id, entry.line, speaker);
    if (entry.choices?.length && entry.next) problems.push(`${id}: choices and next`);
    if (entry.next) {
      reachable.add(entry.next);
      if (!dialogue.nodes[entry.next]) problems.push(`${id}: missing next ${entry.next}`);
    }
    if ((entry.choices?.length ?? 0) > 9) problems.push(`${id}: more than nine choices`);
    for (const [index, choice] of (entry.choices ?? []).entries()) {
      const where = `${id}.${index + 1}`;
      for (const lang of langs) if (!choice.label?.[lang]?.trim()) problems.push(`${where}: missing ${lang} label`);
      checkLine(where, choice.response, speaker);
      reachable.add(choice.next);
      if (!dialogue.nodes[choice.next]) problems.push(`${where}: missing next ${choice.next}`);
    }
  }
  for (const id of ids) if (!reachable.has(id)) problems.push(`${id}: unreachable`);
  if (!ids.some((id) => !dialogue.nodes[id].choices?.length && !dialogue.nodes[id].next)) problems.push('no ending');
  return problems;
}

/**
 * A speech pointer from a bubble to a target point, all in the same pixel space.
 * Returns three points (two on the bubble edge, the tip) or null when the target is inside the bubble.
 */
export function pointerWedge(rect, target, { inset = 14, halfWidth = 10, gap = 4 } = {}) {
  const { left, top, width, height } = rect;
  const right = left + width, bottom = top + height;
  if (target.x >= left && target.x <= right && target.y >= top && target.y <= bottom) return null;
  const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
  // The base sits on the edge nearest to the target, away from the rounded corners.
  const base = { x: clamp(target.x, left + inset, right - inset), y: clamp(target.y, top + inset, bottom - inset) };
  const distance = Math.hypot(target.x - base.x, target.y - base.y);
  if (distance <= gap + 1) return null;
  const ux = (target.x - base.x) / distance, uy = (target.y - base.y) / distance;
  const tip = { x: target.x - ux * gap, y: target.y - uy * gap };
  return [
    { x: base.x - uy * halfWidth, y: base.y + ux * halfWidth },
    { x: base.x + uy * halfWidth, y: base.y - ux * halfWidth },
    tip,
  ];
}

/**
 * Horizontal place of a bubble next to an anchor box (percent of the scene, `[left, top, width, height]`):
 * beside the anchor on the side with more room, so the anchor itself stays visible.
 */
export function bubblePlacement(box, gap = 1.5) {
  if (!box) return { side: 'center' };
  const [left, , width] = box;
  const center = left + width / 2;
  return center >= 50
    ? { side: 'left', end: Math.max(0, 100 - left + gap) }
    : { side: 'right', start: Math.min(100, left + width + gap) };
}
