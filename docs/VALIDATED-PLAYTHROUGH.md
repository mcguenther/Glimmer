# Validated P5.2 playthrough

[validatedPlaythrough.json](../tools/playtest-p1/validatedPlaythrough.json) records one legal run of the P5.2 adventure on the isolated local playtest. It starts at the lower corridor, uncovers and inspects the console, collects the Cabinet rewards, tunes the console, follows the echo, reaches the upper deck, assembles and installs the lens, powers the Workshop circuit and stays for Pip’s final reply. It uses the compact Arboretum that the existing **Start fresh** control opens. Both puzzles use their ordinary controls.

The ordered `events` array is the version 1 contract for the reader and the gameplay branch tools. Position in the array distinguishes occurrences. For example, two consecutive inspections of the same uncovered console produce two occurrences of the same catalogue ID. Speech highlighting, inline fallback text and changes to a component's layout produce no additional occurrences.

- `type: 'cue'` identifies an accepted game action by `action` and `room`. A `null` room means the corridor. Additional fields name the item, interaction, destination or puzzle input as applicable. A tuning or circuit cue has a `result` when the action solves the puzzle.
- `type: 'dialogue'` identifies an occurrence by `lineId`, `speaker`, `room` and `delivery` (`speech` for the regular speech/subtitle path, `text` for in-game feedback). `parameters.en` and `parameters.de` contain the localized values used by the game. An empty object means the line takes no parameters.

```js
import trace from '../tools/playtest-p1/validatedPlaythrough.json' with { type: 'json' };
import { loadFixture } from '../tools/playtest-p1/loadFixture.js';
import { resolveDialogue } from '../src/engine/dialogue.js';

const { fixture: { dialogue } } = loadFixture();
const lang = 'de';
const script = trace.events.map(event => event.type === 'dialogue'
  ? { ...event, ...resolveDialogue(dialogue.lines, event.lineId, lang, event.parameters[lang]) }
  : event);
```

The trace carries no authored line text. Render the trace against the catalogue for the same checkout. The catalogue still contains dialogue outside this path, including alternate inspections, guidance and other possible routes. The trace describes the one recorded route through the adventure.

## Browser verification

Run the following from the repository root with Playwright Chromium installed and ports 4400 and 4401 available.

```sh
npm run build
npm run test:e2e -- tests/e2e/playthrough.spec.js
```

The test drives the existing player interface in three fresh browser contexts. It clicks the painted regions through the real masks, sets the tuning sliders, rotates the circuit tiles and waits for the actual post-puzzle subtitles. The two English event streams must match exactly. The German stream must have the same order and the matching localized parameter values. The test compares those streams with the JSON artifact. To update the artifact after an intentional route or content change, run the focused test with `GLIMMER_UPDATE_PLAYTHROUGH=1` and review the diff.

The invalid route inserts a Workshop visit immediately after taking the lift. The runner reports the first failing step and the missing focusing prism. It throws before subsequent steps can execute, and only returns a trace after the final reply has been reached. The local preview captures events in memory. The test checks the ordinary save, settings and language sentinels, preview persistence and service-worker isolation.
