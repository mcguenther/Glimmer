# Playtest dialogue catalogue

The catalogue covers the isolated adventure based on [the P5.2 playtest](https://github.com/mcguenther/Glimmer/tree/50b7f49) and the separate speaker examples. The preview game and Workbench can read the same catalogue without opening a browser or reproducing gameplay rules.

```js
import { loadFixture } from '../tools/playtest-p1/loadFixture.js';

const { fixture: { dialogue } } = loadFixture();
const reply = dialogue.lines['epilogue.ship-answer'];
```

- `dialogue.lines` is a read-only index by stable line ID. IDs already used by the mission pack are preserved. New IDs have an `adventure.` prefix.
- Each record has `id`, a cast ID in `speaker`, `text.en` and `text.de`, and the authoring locations in `source.en` and `source.de`. Text carries any named placeholders such as `{item}`, which are listed in `parameters`.
- `triggers` lists the playback bindings, each with a named `event` and its source. Some records have several triggers, such as a room introduction and a repeated inspection. A trigger describes a possible use of a line. To establish the actual order for a playthrough, use the game's actions.
- `voice` lists the languages with matching recorded words. The preview uses the new source as unvoiced text when a local edit changes a recording's words. The [published mission checks](../tests/content/missions.test.js) still require matching recordings.
- `dialogue.refs` gives the effective IDs for preview components. `resolveDialogue(lines, id, lang, values)` in [the engine](../src/engine/dialogue.js) returns the localized playback value.
- `dialogue.examples` contains the scene conversations authored in [dialogues.json](../tools/playtest-p1/dialogues.json). The graph uses catalogue IDs for spoken lines, player choices and farewells. A mission line keeps its existing ID and text source when a scene example reuses it.

Authoring locations use a repository-relative path followed by a JSON Pointer. Triggers in Vue components identify their owning member or component. Room selections and explicit fixture overrides establish which lines are active in the adventure. The original dark-corner response is superseded by Pip's fixture response in this preview. The linear mission retains the original response.

Edit the indicated source and reload the catalogue through `loadFixture()`. The local preview reloads when watched dialogue sources change. Menu controls, objective captions and status labels are outside the catalogue. Character-attributed help, case feedback and named search hints are included even when they are displayed as text only.

Run `npm test -- tests/content/dialogueCatalogue.test.js` to check the 146 dialogue records, both languages, source locations, stable references, repeated triggers, parameter rendering, edited text, recording compatibility and source diagnostics.
