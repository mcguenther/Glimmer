import { doors } from './corridor/places.js';

// UI and presentation for the isolated conversations authored in dialogues.json.

export const dialogueUi = {
  de: {
    examples: 'Sprecherbeispiele',
    back: 'Zum Playtest',
    talk: 'Ansprechen',
    replay: 'Gespräch neu starten',
    replies: 'Deine Antworten',
    next: 'Weiter',
    talkTo: (name) => `${name} ansprechen`,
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
    next: 'Continue',
    talkTo: (name) => `Talk to ${name}`,
    from: (name) => `From ${name}`,
    continueHandover: 'Continue to tool case',
    handoverExample: 'Item handover test',
    intercom: 'Ship intercom',
    unvoiced: 'New lines are not voiced yet.',
  },
};

/**
 * How each speaker appears. `intercom`: named warm card with a signal icon, no pointer unless the
 * scene has a local anchor. `companion`: Pip's teal symbol with a pointing bubble. `muted`: the small
 * voice, unanchored unless the scene offers a shared anchor. `local`: a speaker standing in the scene.
 * Names of mission speakers come from the mission cast; `name` is only for preview speakers.
 */
export const speakers = {
  visitor: { name: { de: 'Du', en: 'You' } },
  ship: { kind: 'intercom' },
  pip: { kind: 'companion' },
  'small-voice': { kind: 'muted' },
  schwelle: { kind: 'local', name: { de: 'Schwelle', en: 'Threshold' } },
  register: { kind: 'local', name: { de: 'Register', en: 'Register' } },
  ranke: { kind: 'local', name: { de: 'Ranke', en: 'Ranke' } },
};

/**
 * Named places a speaker can point at, per scene. Room boxes are scene pixels like room.json
 * (`bbox`); the corridor uses percent (`box`). `aim` is the height of the pointed spot.
 */
export const anchors = {
  hall: { 'core-door': { box: doors[1].box, aim: .45 } },
  core: { crystal: { bbox: [1230, 140, 1530, 1100], aim: .3 } },
};
