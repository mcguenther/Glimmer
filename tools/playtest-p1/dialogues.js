// Preview-only conversations for reviewing the in-scene dialogue presentation (issue #22).
// New lines are drafts and unvoiced. A `{ lineId }` reuses an existing mission line, its speaker and voice.
// Presentation only: none of these conversations changes the story state.
// `farewell` is the reply that leaves the conversation; it always closes the list of replies.
// `again` is the short greeting when a character is addressed after the first conversation (unvoiced).
// `talk` says how the player addresses the character again: a scene anchor, the intercom or Pip's symbol.

export const dialogueUi = {
  de: {
    examples: 'Sprecherbeispiele',
    back: 'Zum Playtest',
    talk: 'Ansprechen',
    replay: 'Gespräch neu starten',
    replies: 'Deine Antworten',
    you: 'Du',
    talkTo: (name) => `${name} ansprechen`,
    intercom: 'Bordsprechanlage',
    unvoiced: 'Neue Zeilen sind noch nicht vertont.',
  },
  en: {
    examples: 'Speaker examples',
    back: 'Back to playtest',
    talk: 'Talk',
    replay: 'Restart conversation',
    replies: 'Your replies',
    you: 'You',
    talkTo: (name) => `Talk to ${name}`,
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
  ship: { kind: 'intercom' },
  pip: { kind: 'companion' },
  'small-voice': { kind: 'muted' },
  schwelle: { kind: 'local', name: { de: 'Schwelle', en: 'Threshold' } },
};

/**
 * Named places a speaker can point at, per scene. Room boxes are scene pixels like room.json
 * (`bbox`); the corridor drawing uses percent (`box`). `aim` is the height of the pointed spot.
 */
export const anchors = {
  hall: { 'core-door': { box: [65.125, 23.333, 22.875, 57.222], aim: .45 } },
  core: { crystal: { bbox: [1230, 140, 1530, 1100], aim: .3 } },
};

const deckShip = {
  title: { de: 'Das Schiff auf dem Aussichtsdeck', en: 'The Ship on the Observation Deck' },
  scene: 'observation-deck',
  checkpoint: 'upper',
  speaker: 'ship',
  talk: { kind: 'intercom' },
  farewell: { de: 'Danke, Schiff. Bis gleich.', en: 'Thanks, Ship. Talk soon.' },
  again: { de: 'Bordsprechanlage bereit. Was gibt es?', en: 'Intercom ready. What is it?' },
  start: 'chairs',
  nodes: {
    chairs: {
      line: {
        de: 'Willkommen auf dem Aussichtsdeck. Ich habe heute Morgen die Sessel umgestellt. Zweimal. Es ist an sich eine sehr gelungene Aufstellung.',
        en: 'Welcome to the Observation Deck. I rearranged the armchairs this morning. Twice. It is, in itself, a very successful arrangement.',
      },
      choices: [
        {
          label: { de: 'Sieht gemütlich aus.', en: 'Looks cosy.' },
          response: {
            de: 'Danke. Ich stelle sie vorsichtshalber trotzdem noch einmal um.',
            en: 'Thank you. I shall rearrange them once more, just to be safe.',
          },
          next: 'window',
        },
        {
          label: { de: 'Warum zweimal?', en: 'Why twice?' },
          response: {
            de: 'Beim ersten Mal sah es zu sehr nach Empfang aus. Beim zweiten Mal nicht genug.',
            en: 'The first time it looked too much like a reception. The second time, not enough.',
          },
          next: 'chairs',
        },
        {
          label: { de: 'Ich sehe mich erst mal um.', en: 'I’ll have a look around first.' },
          response: {
            de: 'Selbstverständlich. Die Sessel stehen bereit, falls du dich setzen möchtest.',
            en: 'Of course. The armchairs are ready should you wish to sit down.',
          },
          next: 'done',
        },
      ],
    },
    window: {
      speaker: 'small-voice',
      line: { de: 'Vielleicht doch lieber zum Fenster hin.', en: 'Maybe facing the window after all.' },
      next: 'done',
    },
    done: {
      line: { de: 'Ich bin dann in der Sprechanlage, falls du mich brauchst.', en: 'I’ll be on the intercom if you need me.' },
    },
  },
};

const deckPip = {
  title: { de: 'Pip auf dem Aussichtsdeck', en: 'Pip on the Observation Deck' },
  scene: 'observation-deck',
  checkpoint: 'upper',
  speaker: 'pip',
  talk: { kind: 'companion' },
  farewell: { de: 'Ciao, Pip, bis zum nächsten Mal.', en: 'Bye, Pip, see you later.' },
  again: { de: 'Bin noch da! Was gibt’s?', en: 'Still here! What’s up?' },
  start: 'telescope',
  nodes: {
    telescope: {
      line: {
        de: 'Ich habe das Teleskop gescannt. Ergebnis: Es ist ein Teleskop. Aber ein verdächtig gut geputztes.',
        en: 'I scanned the telescope. Result: it is a telescope. But a suspiciously well-polished one.',
      },
      choices: [
        {
          label: { de: 'Verdächtig inwiefern?', en: 'Suspicious how?' },
          response: {
            de: 'Niemand putzt etwas so gründlich ohne Grund. Außer dem Schiff. Das putzt alles so gründlich. Hm.',
            en: 'Nobody polishes anything that thoroughly without a reason. Except the Ship. It polishes everything that thoroughly. Hm.',
          },
          next: 'telescope',
        },
        {
          label: { de: 'Gute Arbeit, Pip.', en: 'Good work, Pip.' },
          response: {
            de: 'Danke. Das schreibe ich auf meine Liste. Unter „Gute Arbeit“.',
            en: 'Thank you. I’m putting that on my list. Under “good work”.',
          },
          next: 'done',
        },
      ],
    },
    done: {
      line: { de: 'Wenn du Hilfe brauchst, frag mich einfach. Mein Scanner ist bereit.', en: 'If you need help, just ask. My scanner is ready.' },
    },
  },
};

const core = {
  title: { de: 'Schiff, leise Stimme und Pip im Kern', en: 'Ship, small voice and Pip in the Core' },
  scene: 'core',
  checkpoint: 'carrying',
  speaker: 'ship',
  talk: { anchor: 'crystal' },
  farewell: { de: 'Ich sehe mich dann mal um.', en: 'I’ll have a look around, then.' },
  again: { de: 'Noch etwas? Ich höre zu. Ganz leise.', en: 'Something else? I am listening. Very quietly.' },
  anchors: { ship: 'crystal', 'small-voice': 'crystal' },
  start: 'warming',
  nodes: {
    warming: { line: { lineId: 'core-enter.ship-warming' }, next: 'look' },
    look: { speaker: 'small-voice', line: { lineId: 'core-enter.voice-look' }, next: 'hum' },
    hum: {
      speaker: 'pip',
      line: { lineId: 'core-enter.pip-hum' },
      choices: [
        {
          label: { de: 'Für mich klingt es ganz schön.', en: 'It sounds lovely to me.' },
          response: {
            speaker: 'ship',
            de: 'Das ist sehr freundlich. Ich lege es unter „nicht ganz objektiv“ ab.',
            en: 'That is very kind. I shall file it under “not entirely objective”.',
          },
          next: 'end',
        },
        {
          label: { de: 'Wer hat da gerade gesprochen?', en: 'Who just spoke?' },
          response: {
            de: 'Das wüsste ich auch gern. Mein Scanner sagt: das Schiff. Das Schiff sagt: niemand.',
            en: 'I’d like to know that too. My scanner says: the Ship. The Ship says: nobody.',
          },
          next: 'end',
        },
      ],
    },
    end: { line: { de: 'Sieh dich ruhig um. Aber bitte behutsam.', en: 'Do have a look around. Gently, please.' } },
  },
};

const door = {
  title: { de: 'Die melancholische Tür', en: 'The melancholic door' },
  scene: 'hall',
  checkpoint: 'start',
  speaker: 'schwelle',
  talk: { anchor: 'core-door' },
  farewell: { de: 'Ich komme später wieder vorbei.', en: 'I’ll drop by again later.' },
  again: { de: 'Oh, du schon wieder! Dich habe ich sofort bemerkt.', en: 'Oh, you again! I noticed you right away.' },
  anchors: { schwelle: 'core-door' },
  start: 'unnoticed',
  nodes: {
    unnoticed: {
      line: {
        de: 'Weißt du, was das Schlimmste an einer offenen Tür ist? Man sieht sie nicht mehr. Sobald ich meine Arbeit gut mache, bin ich praktisch nicht vorhanden.',
        en: 'Know the worst thing about being an open door? Nobody sees you. The moment I do my job well, I practically disappear.',
      },
      choices: [
        {
          label: {
            de: 'Ich kann verstehen, dass sich das auf Dauer blöd anfühlt.',
            en: 'I can see how that would get to you after a while.',
          },
          response: {
            de: 'Danke. Sonst werde ich in so einer Situation geölt.',
            en: 'Thank you. Usually this is the part where someone oils me.',
          },
          next: 'host',
        },
        {
          label: {
            de: 'Hast du schon mal versucht, dich um die eigene Achse zu drehen?',
            en: 'Have you ever tried spinning around?',
          },
          response: {
            de: 'Jeden Tag. Mehrmals. Es hat mich bisher nicht besonders weit gebracht.',
            en: 'Every day. Several times. It hasn’t got me very far.',
          },
          next: 'unnoticed',
        },
        {
          label: {
            de: 'Was würdest du denn gern machen, wenn du keine Tür sein müsstest?',
            en: 'What would you like to do if you didn’t have to be a door?',
          },
          response: {
            de: 'Ich hätte gern ein Hobby. Erst dachte ich an Wandern. Die Sache mit den Scharnieren macht es schwierig.',
            en: 'I’d like a hobby. I thought about hiking. The hinges make it tricky.',
          },
          next: 'host',
        },
        {
          label: {
            de: 'Vielleicht komme ich auch mal vorbei, ohne irgendwo durchzuwollen.',
            en: 'Maybe I’ll drop by sometime just to see you.',
          },
          response: {
            de: 'Das wäre neu. Normalerweise lassen sich Besucher nicht einmal Zeit zum Klopfen.',
            en: 'That would be a first. Visitors don’t usually stop long enough to knock.',
          },
          next: 'host',
        },
      ],
    },
    host: {
      line: {
        de: 'Vielleicht könnte ich mal selbst entscheiden, wen ich reinlasse. Und mit den Leuten reden, wenn sie Lust haben.',
        en: 'Maybe I could decide for myself who I let in. And have a chat if they feel like it.',
      },
      choices: [
        {
          label: { de: 'Das klingt nach einem guten Anfang.', en: 'That sounds like a good start.' },
          response: { de: 'Ich probiere es aus.', en: 'I’ll give it a try.' },
          next: 'open',
        },
        {
          label: {
            de: 'Ich würde mich jedenfalls gern mit dir unterhalten.',
            en: 'Well, I’d like to talk with you.',
          },
          response: {
            de: 'Jetzt gleich? … Ach, natürlich. Du musst ja erst mal hinein.',
            en: 'Right now? … Oh, of course. I have to let you in first.',
          },
          next: 'open',
        },
        {
          label: {
            de: 'Schon mal an einen Tag der offenen Tür gedacht?',
            en: 'Have you thought about holding an open house?',
          },
          response: {
            de: 'Pip hat mir einen Kalender geschenkt, in dem jeder Tag ein Tag der offenen Tür ist. Sehr aufmerksam.',
            en: 'Pip gave me a calendar with an open house every day. Very thoughtful.',
          },
          next: 'host',
        },
        {
          label: { de: 'Dann bist du wohl unsere Gastgeberin.', en: 'Then I suppose you’re our host.' },
          response: { de: 'Gastgeberin. Das hat etwas.', en: 'Host. I like the sound of that.' },
          next: 'open',
        },
      ],
    },
    open: {
      line: { de: 'Komm rein. Ich halte dir die Tür auf.', en: 'Come in. I’ll hold the door for you.' },
    },
  },
};

/** Review entries in launcher order. Each starts a disposable run at its legal checkpoint. */
export const dialogues = { door, 'deck-ship': deckShip, 'deck-pip': deckPip, core };

/** Existing mission lines referenced by the conversations above. */
export function dialogueLines() {
  const ids = new Set();
  for (const dialogue of Object.values(dialogues)) {
    for (const node of Object.values(dialogue.nodes)) {
      for (const line of [node.line, ...(node.choices ?? []).map((choice) => choice.response)]) {
        if (line.lineId) ids.add(line.lineId);
      }
    }
  }
  return [...ids];
}
