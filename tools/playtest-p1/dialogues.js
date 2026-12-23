import { doors } from './corridor/places.js';

// UI and presentation for the isolated conversations authored in dialogues.json.

export const dialogueUi = {
  de: {
    examples: 'Sprecherbeispiele',
    back: 'Zum Playtest',
    talk: 'Ansprechen',
    replay: 'Gespräch neu starten',
    replies: 'Deine Antworten',
    talkTo: (name) => `${name} ansprechen`,
    showItem: (item) => `${item} zeigen`,
    from: (name) => `Von ${name}`,
    continueHandover: 'Weiter zum Koffer',
    handoverExample: 'Test der Gegenstandsübergabe',
    intercom: 'Bordsprechanlage',
    unvoiced: 'Neue Zeilen sind noch nicht vertont.',
  },
  en: {
    examples: 'Speaker examples',
    back: 'Back to playtest',
    talk: 'Talk',
    replay: 'Restart conversation',
    replies: 'Your replies',
    talkTo: (name) => `Talk to ${name}`,
    showItem: (item) => `Show ${item}`,
    from: (name) => `From ${name}`,
    continueHandover: 'Continue to tool case',
    handoverExample: 'Item handover test',
    intercom: 'Ship intercom',
    unvoiced: 'New lines are not voiced yet.',
  },
};

/**
 * Speakers the shipped mission does not have, in the shape of its cast. The speakers of the mission itself
 * keep the name, colour and symbol of mission.json.
 */
export const speakers = {
  visitor: { name: { de: 'Du', en: 'You' } },
  schwelle: { name: { de: 'Schwelle', en: 'Threshold' }, look: { color: '#EE9C80', symbol: 'door' } },
  register: { name: { de: 'Register', en: 'Register' }, look: { color: '#8FBDEE', symbol: 'book' } },
  ranke: { name: { de: 'Ranke', en: 'Ranke' }, look: { color: '#A9D66E', symbol: 'leaf' } },
};

/**
 * Named places where a speaker is addressed, per scene. Room boxes are scene pixels like room.json
 * (`bbox`); the corridor uses percent (`box`). `aim` is the height of the marked spot.
 */
export const anchors = {
  hall: { 'core-door': { box: doors[1].box, aim: .45 } },
  // Below the hovering figure of Register (figures/stage.js).
  cabinet: { register: { bbox: [832, 0, 1326, 703], aim: .95 } },
  core: { crystal: { bbox: [1230, 140, 1530, 1100], aim: .3 } },
};
