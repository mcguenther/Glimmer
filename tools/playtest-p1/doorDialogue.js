export const doorUi = {
  de: {
    title: 'Die melancholische Tür',
    back: 'Zum Playtest',
    talk: 'Ansprechen',
    invite: 'Sprich die Tür zum Kern an.',
    replay: 'Gespräch neu starten',
    opened: 'Tür geöffnet',
    replies: 'Deine Antworten',
    you: 'Du',
    continue: 'Weiter',
  },
  en: {
    title: 'The melancholic door',
    back: 'Back to playtest',
    talk: 'Talk',
    invite: 'Talk to the door to the Core.',
    replay: 'Restart conversation',
    opened: 'Door open',
    replies: 'Your replies',
    you: 'You',
    continue: 'Continue',
  },
};

export const doorDialogue = {
  speaker: { de: 'Schwelle', en: 'Threshold' },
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
