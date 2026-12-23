import { spots } from '../script-reader/labels.js';

/** Wording for script entries, shared by the reader and the preview. */
export const passageUi = {
  de: {
    title: 'Einstieg aus dem Skript', play: 'Ab hier im Spiel testen', back: 'Zum Skript', restart: 'Neu ab hier',
    now: 'Die Zeile kommt gleich von selbst.', follows: 'Danach folgt die Zeile von selbst.',
    unsupported: 'Kein Einstieg ins Spiel',
    problems: {
      situation: 'Im Beispieldurchlauf gibt es keine Situation, in der diese Zeile fällt.',
      run: 'Der Beispieldurchlauf passt hier nicht mehr zum Spiel. Zeichne ihn neu auf.',
      stale: 'Dieser Einstieg gehört zu einer anderen Fassung des Skripts. Lade das Skript neu und wähle die Stelle noch einmal.',
      unknown: 'Diese Stelle gibt es im Skript nicht.',
      failed: 'Der Einstieg lässt sich im Spiel nicht mehr herstellen.',
    },
  },
  en: {
    title: 'Entry from the script', play: 'Play from here', back: 'To the script', restart: 'Restart here',
    now: 'The line follows by itself.', follows: 'Then the line follows by itself.',
    unsupported: 'No entry into the game',
    problems: {
      situation: 'The example run has no situation in which this line occurs.',
      run: 'The example run no longer matches the game here. Record it again.',
      stale: 'This entry belongs to a different version of the script. Reload the script and select the passage again.',
      unknown: 'The script has no such passage.',
      failed: 'The game can no longer reach this entry.',
    },
  },
};

const steps = {
  de: {
    'open-case': () => 'Werkzeugkoffer öffnen',
    take: ({ item }) => `${item} nehmen`,
    use: ({ item, spot }) => `${item} hier verwenden: ${spot}`,
    'open-lift': () => 'An den Aufzug treten',
    show: ({ item, name }) => `${name} anklicken und ${item} zeigen`,
    examine: ({ item }) => `Im Koffer untersuchen: ${item}`,
    combine: ({ items, times }) => `Im Koffer kombinieren: ${items}${times}`,
    find: ({ item }) => `Finden: ${item}`,
    inspect: ({ spot }) => `Anklicken: ${spot}`,
    hint: () => 'Pip um einen Hinweis bitten',
    press: ({ button }) => `„${button}“ anklicken`,
    talk: ({ name }) => `Ansprechen: ${name}`,
    choose: ({ line }) => `Antworten: „${line}“`,
  },
  en: {
    'open-case': () => 'Open the tool case',
    take: ({ item }) => `Take ${item}`,
    use: ({ item, spot }) => `Use ${item} here: ${spot}`,
    'open-lift': () => 'Step up to the lift',
    show: ({ item, name }) => `Click ${name} to show ${item}`,
    examine: ({ item }) => `Examine in the case: ${item}`,
    combine: ({ items, times }) => `Combine in the case: ${items}${times}`,
    find: ({ item }) => `Find: ${item}`,
    inspect: ({ spot }) => `Click: ${spot}`,
    hint: () => 'Ask Pip for a hint',
    press: ({ button }) => `Click “${button}”`,
    talk: ({ name }) => `Talk to: ${name}`,
    choose: ({ line }) => `Reply: “${line}”`,
  },
};

/** What the player still has to do before the line, in order. */
export function describeSteps({ mission, texts, dialogue, ui }, plan, lang) {
  const { items } = texts[lang];
  return plan.steps.map(step => steps[lang][step.do]({
    item: items[step.item],
    items: step.items?.map(id => items[id]).join(' + '),
    times: step.times > 1 ? ` (${step.times}×)` : '',
    spot: spots[step.interaction]?.[lang === 'de' ? 0 : 1],
    button: ui[lang][step.button],
    name: mission.cast[step.speaker]?.name[lang],
    line: dialogue.lines[step.lineId]?.text[lang],
  }));
}
