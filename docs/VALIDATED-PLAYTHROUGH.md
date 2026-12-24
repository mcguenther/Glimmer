# Validated P5.2 playthrough

[validatedPlaythrough.json](../tools/playtest-p1/validatedPlaythrough.json) records one legal run of the P5.2 adventure on the isolated local playtest. It starts in the arrival vestibule. Pip welcomes the visitor, who finds ten of Pip's things, takes the recovered cell from the case and uses it on Pip to register. The visitor then enters the lower corridor, hears the ship explain the two repairs and asks about cake. From there the route follows the lower deck of [#28](https://github.com/mcguenther/Glimmer/issues/28). The visitor uncovers and inspects the console, asks Register about the fork, completes the inventory list and borrows the tuning fork and the lodestone. The lodestone pulls the service key from behind the lift's grille and the key unlocks the lift. The visitor then tunes the console and returns to the changed Cabinet, where Register asks for help. The second search of [#42](https://github.com/mcguenther/Glimmer/issues/42) brings the winding key's anecdote and Pip's monocle. Upstairs the visitor finds the watering can, tidies up for Ranke, asks about its lamp plant, waters the lantern bloom and lights the Observation Deck with it. With the prism the visitor clears Flick's workbench, inspects the empty mount, assembles the lens, installs it and connects the circuit. The ship changes the subject. On the Observation Deck the visitor reads its excuses, suspects the goat and Flick, then names the ship. The ship explains itself, the visitor jokes about the goat, asks whether it wants to try, winds up the beetle and presses Send. After Stillgrund's musical reply the visitor says that it sounded a little off-key. The run ends with the farewell on the deck ([#29](https://github.com/mcguenther/Glimmer/issues/29)). The tuning puzzle uses its ordinary controls. The Workshop test entry reaches its state through the same actions; `tests/e2e/p1-rooms.spec.js` uses it to let Pip finish the circuit.

The ordered `events` array is the version 1 contract for the reader and the gameplay branch tools. Position in the array distinguishes occurrences. For example, two consecutive inspections of the same uncovered console produce two occurrences of the same catalogue ID. Speech highlighting, inline fallback text and changes to a component's layout produce no additional occurrences.

- `type: 'cue'` identifies an accepted game action by `action` and `room`. The opening uses the scene IDs `arrival-vestibule` and `lower-corridor`. A `null` room still identifies corridor actions elsewhere in the preview. Additional fields name the item, interaction, destination or puzzle input as applicable. A tuning or circuit cue has a `result` when the action solves the puzzle.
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
npm run test:e2e -- tests/e2e/arrival.spec.js tests/e2e/playthrough.spec.js
```

The test drives the existing player interface in two fresh browser contexts, one per language. It clicks the painted regions through the real masks, sets the tuning sliders and presses through every line of the story scenes. Both event streams must have the same order and the matching localized parameter values. The test compares them with the JSON artifact. To update the artifact after an intentional route or content change, run the focused test with `GLIMMER_UPDATE_PLAYTHROUGH=1` and review the diff.

The runner only returns a trace after the farewell has been heard. The local preview captures events in memory. The test checks the ordinary save, settings and language sentinels, preview persistence and service-worker isolation.

## Review the opening

Run `npm run dev:p1`, open http://localhost:4401/ and choose **Start fresh**. Technical checks cover the two interface languages, regular mouse play, 1024 × 768 landscape Chromium touch emulation, saved finds, scanner installation, returning to the vestibule and the optional replies. To review or edit the opening lines, run `npm run dev:reader`, open http://localhost:4402/ and use the reader’s **Edit dialogue** controls. Human playtesting and recording approval are pending.
