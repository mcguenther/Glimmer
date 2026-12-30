/** Every word the viewer shows. Story texts come first; ids are only a last resort. */
const list = (value) => [value].flat();

export const UI = {
  de: {
    title: 'Spiellogik', story: 'Geschichte', close: 'Schließen', findings: 'Befunde', play: 'Durchspielen', chart: 'Ablaufplan',
    none: 'Keine Befunde.', error: 'Fehler', hint: 'Hinweis', route: 'So kommt es dazu', atStart: 'Gilt schon ganz am Anfang.', replay: 'Weg durchspielen',
    remarks: 'Bemerkungen zeigen', start: 'Start', end: 'Ende', required: 'Pflicht', needed: 'nötig', optional: 'freiwillig', done: 'erledigt', open: 'jetzt möglich',
    need: 'braucht vorher', any: 'eines davon reicht', order: 'Reihenfolge', before: 'zuerst',
    place: 'Ort', inventory: 'Inventar', empty: 'leer', states: 'Zustände der Dinge', actions: 'Handlungen', ways: 'Wege', looks: 'Ansehen und Reden ohne Folgen',
    nothing: 'Hier ist gerade nichts möglich.', undo: 'Rückgängig', restart: 'Von vorn', jump: 'Spiel hier starten', reached: 'Ende erreicht!',
    replayed: 'Weg aus dem Befund nachgespielt.', fromGame: 'Stand aus dem laufenden Spiel.', history: 'Bisher',
    broken: 'Der Ablaufplan erscheint, sobald die Datei in Ordnung ist.',
  },
  en: {
    title: 'Game logic', story: 'Story', close: 'Close', findings: 'Findings', play: 'Play through', chart: 'Dependency chart',
    none: 'No findings.', error: 'Error', hint: 'Note', route: 'How it happens', atStart: 'True from the very start.', replay: 'Play this route',
    remarks: 'Show remarks', start: 'Start', end: 'End', required: 'required', needed: 'needed', optional: 'optional', done: 'done', open: 'possible now',
    need: 'needs first', any: 'any one is enough', order: 'order', before: 'first',
    place: 'Place', inventory: 'Inventory', empty: 'empty', states: 'State of things', actions: 'Actions', ways: 'Ways', looks: 'Look and talk without effect',
    nothing: 'Nothing is possible here right now.', undo: 'Undo', restart: 'Start over', jump: 'Start the game here', reached: 'End reached!',
    replayed: 'The route of the finding was played.', fromGame: 'State of the running game.', history: 'So far',
    broken: 'The chart appears once the file is sound.',
  },
};

export const KINDS = {
  de: { 'broken-link': 'Datei fehlerhaft', unreachable: 'Nie erreichbar', 'dead-end': 'Sackgasse', skipped: 'Übersprungen', 'wrong-order': 'Falsche Reihenfolge', ambiguous: 'Nicht eindeutig', useless: 'Ohne Zweck' },
  en: { 'broken-link': 'Broken file', unreachable: 'Unreachable', 'dead-end': 'Dead end', skipped: 'Skipped', 'wrong-order': 'Wrong order', ambiguous: 'Ambiguous', useless: 'Useless' },
};

const count = (n, one, many, language) => `${n.toLocaleString(language)} ${n === 1 ? one : many}`;

/** The one line on top. Something not fully checked never reads as fine. */
export function verdict({ complete, states, findings }, language) {
  const de = language === 'de';
  const errors = findings.filter((finding) => finding.level === 'error').length;
  const hints = findings.length - errors;
  const found = [
    errors && count(errors, de ? 'Fehler' : 'error', de ? 'Fehler' : 'errors', language),
    hints && count(hints, de ? 'Hinweis' : 'note', de ? 'Hinweise' : 'notes', language),
  ].filter(Boolean).join(de ? ' und ' : ' and ');
  const seen = count(states, de ? 'Zustand' : 'state', de ? 'Zustände' : 'states', language);
  if (!complete) {
    return { tone: errors ? 'bad' : 'unsure', title: de ? 'Nicht vollständig geprüft' : 'Not fully checked',
      text: de ? `Nach ${seen} abgebrochen. ${found ? `Bisher ${found}. ` : ''}Es kann weitere Fehler geben.` : `Stopped after ${seen}. ${found ? `So far ${found}. ` : ''}There may be more faults.` };
  }
  if (findings.some((finding) => finding.kind === 'broken-link')) return { tone: 'bad', title: de ? `${found} in der Datei` : `${found} in the file`, text: de ? 'Gespielt wurde noch nichts.' : 'Nothing has been played yet.' };
  if (errors) return { tone: 'bad', title: de ? `${found} gefunden` : `${found} found`, text: de ? `${seen}, jede Reihenfolge geprüft.` : `${seen}, every order checked.` };
  return { tone: 'good', title: de ? `Alles in Ordnung: ${seen}, jede Reihenfolge geprüft` : `All is well: ${seen}, every order checked`, text: found ? (de ? `Dazu ${found}.` : `Also ${found}.`) : '' };
}

export function namer(data, texts = {}, language = 'de') {
  const said = (entry) => entry?.[language];
  const plain = (id) => String(id).replace(/[-_]+/g, ' ').replace(/^./, (first) => first.toUpperCase());
  const target = (id) => said(texts.targets?.[id]?.name) ?? plain(id);
  const item = (id) => said(texts.items?.[id]?.name) ?? plain(id);
  const place = (id) => said(texts.places?.[id]?.name) ?? plain(id);
  const thing = (id) => said(texts.things?.[id]?.name) ?? target(id);
  const state = (of, id) => said(texts.things?.[of]?.states?.[id]) ?? id;
  const action = (id) => {
    const step = data.steps?.[id];
    // A reply is named by what the player says.
    const reply = step?.do?.say !== undefined && said(texts.steps?.[id]?.reply);
    if (reply) return language === 'de' ? `„${reply}“` : `“${reply}”`;
    const own = said(texts.steps?.[id]?.action);
    if (own || !step?.do) return own ?? id;
    if (step.do.look) return language === 'de' ? `${target([step.do.look].flat()[0])} ansehen` : `Look at: ${target([step.do.look].flat()[0])}`;
    return said(texts.targets?.[[step.do.use ?? step.do.talk].flat()[0]]?.action) ?? id;
  };
  // Two steps must not carry one name, or a route cannot be read.
  const names = new Map();
  const seen = {};
  for (const id of Object.keys(data.steps ?? {})) {
    const name = action(id);
    seen[name] = (seen[name] ?? 0) + 1;
    names.set(id, seen[name] > 1 && !data.steps[id].do?.look ? `${name} (${seen[name]})` : name);
  }
  const step = (id) => names.get(id) ?? id;
  const way = (to) => said(texts.places?.[to]?.action) ?? (language === 'de' ? `Weg nach: ${place(to)}` : `Go to: ${place(to)}`);
  const move = (one) => (one.go === undefined ? step(one.step) : way(one.go));
  return { item, place, thing, state, step, way, move };
}

const PARTS = { places: ['Orte', 'places'], things: ['Dinge', 'things'], steps: ['Schritte', 'steps'], items: ['Gegenstände', 'items'], start: ['Anfang', 'start'], end: ['Ende', 'end'] };

/** One sentence for a finding of checkStory. */
export function sentence({ kind, subject, detail = {} }, names, language) {
  const de = language === 'de';
  const q = (text) => (de ? `„${text}“` : `“${text}”`);
  const join = (values) => values.join(de ? ' oder ' : ' or ');
  if (kind === 'broken-link') {
    const where = PARTS[subject]?.[de ? 0 : 1] ?? q(subject);
    const what = q(detail.value);
    const problem = {
      malformed: [`ist der Eintrag ${what} falsch aufgebaut`, `the entry ${what} is malformed`],
      'unknown-place': [`wird der unbekannte Ort ${what} genannt`, `the unknown place ${what} is named`],
      'unknown-item': [`wird der unbekannte Gegenstand ${what} genannt`, `the unknown item ${what} is named`],
      'unknown-step': [`wird der unbekannte Schritt ${what} genannt`, `the unknown step ${what} is named`],
      'unknown-thing': [`wird das unbekannte Ding ${what} genannt`, `the unknown thing ${what} is named`],
      'unknown-state': [`wird ein Zustand genannt, den es nicht gibt (${detail.value})`, `a state that does not exist is named (${detail.value})`],
      'unknown-key': [`steht das unbekannte Feld ${what}`, `there is the unknown field ${what}`],
      'reserved-name': [`ist der Name ${what} für die Regeln reserviert`, `the name ${what} is reserved for the rules`],
      'missing-state': [`fehlt der Anfangszustand von ${what}`, `the start state of ${what} is missing`],
    }[detail.problem][de ? 0 : 1];
    return de ? `Bei ${where} ${problem}.` : `In ${where}, ${problem}.`;
  }
  if (kind === 'ambiguous') {
    const steps = detail.steps.map((id) => q(names.step(id)));
    const all = `${steps.slice(0, -1).join(', ')} ${de ? 'und' : 'and'} ${steps.at(-1)}`;
    return de ? `${all} hängen an derselben Handlung. Sind mehrere möglich, passiert nur ${q(names.step(subject))}.`
      : `${all} answer to the same action. When several are possible, only ${q(names.step(subject))} happens.`;
  }
  if (kind === 'skipped') return de ? `Man kommt ans Ende, ohne ${q(names.step(subject))} zu tun, obwohl das Pflicht ist.` : `The end can be reached without ${q(names.step(subject))}, although it is required.`;
  if (kind === 'wrong-order') return de ? `${q(names.step(subject))} geht schon, bevor ${q(names.step(detail.first))} passiert ist.` : `${q(names.step(subject))} is possible before ${q(names.step(detail.first))} has happened.`;
  if (kind === 'dead-end') {
    const move = q(detail.type === 'exit' ? names.way(subject) : names.step(subject));
    return de ? `Nach ${move} kann es passieren, dass das Ende nicht mehr erreichbar ist.` : `After ${move} the end may be out of reach for good.`;
  }
  if (kind === 'useless') {
    if (detail.type === 'item') return de ? `Den Gegenstand ${q(names.item(subject))} braucht man nirgends.` : `The item ${q(names.item(subject))} is never needed.`;
    return de ? `Vom Zustand von ${q(names.thing(subject))} hängt nichts ab.` : `Nothing depends on the state of ${q(names.thing(subject))}.`;
  }
  if (detail.type === 'end') return de ? 'Das Ende ist nie erreichbar.' : 'The end can never be reached.';
  if (detail.type === 'state') return de ? `${q(names.thing(subject))} kommt nie in den Zustand ${q(names.state(subject, detail.state))}.` : `${q(names.thing(subject))} is never ${q(names.state(subject, detail.state))}.`;
  if (detail.type === 'item') return de ? `Den Gegenstand ${q(names.item(subject))} bekommt man nie.` : `The item ${q(names.item(subject))} can never be obtained.`;
  if (detail.type === 'place') return de ? `In den Ort ${q(names.place(subject))} kommt man nie.` : `The place ${q(names.place(subject))} can never be entered.`;
  const needed = (part) => {
    if (part.need === 'at') return de ? `man ist in: ${join(part.places.map(names.place))}` : `being in ${join(part.places.map(names.place))}`;
    if (part.need === 'thing') return `${names.thing(part.thing)}: ${join(list(part.states).map((id) => names.state(part.thing, id)))}`;
    if (part.need === 'has') return de ? `${q(names.item(part.item))} im Inventar` : `holding ${q(names.item(part.item))}`;
    if (part.need === 'lacks') return de ? `${q(names.item(part.item))} nicht im Inventar` : `not holding ${q(names.item(part.item))}`;
    if (part.need === 'done') return de ? `${q(names.step(part.step))} ist passiert` : `${q(names.step(part.step))} has happened`;
    return de ? `${q(names.step(part.step))} ist noch nicht passiert` : `${q(names.step(part.step))} has not happened`;
  };
  const never = detail.never?.length ? (de ? ` Nie erfüllt: ${detail.never.map(needed).join(', ')}.` : ` Never met: ${detail.never.map(needed).join(', ')}.`) : '';
  return (de ? `${q(names.step(subject))} ist nie möglich.` : `${q(names.step(subject))} is never possible.`) + never;
}
