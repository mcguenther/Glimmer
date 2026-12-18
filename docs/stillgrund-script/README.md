# Stillgrund script drafts

The German-first editorial draft is held in [act-i.de.json](act-i.de.json). It is planning content, outside public/, not connected to the running game or workbench. The Act I map, dependencies and puzzle descriptions live in [the revision](../STILLGRUND-ACT-I-REVISION.md); [character cards](../STILLGRUND-CHARACTERS.md) contain writing guidance, not an independent dialogue catalogue.

## Data contract for editorial work (provisional)

- The `lines` dictionary follows the established mission `text/de.json` structure: stable line ID -> speaker ID and German text. Do not change an ID for copy edits. Player lines exist only for explicit choices. Dialogue, responses and objectives have separate stable IDs.
- The scene/event index references line IDs in order, describes triggers, optional searches and consequences, and includes editorial staging notes. Triggers/effects are human-readable draft notes, not an alternative executable rule system.
- Branching conversations have node IDs, ordered options with IDs (displayed 1, 2, 3, 4 etc.), player line references, response line references and next-node references. A silly option can return to the same node. The same choice can be selected with mouse or keyboard. Inventory use is a separate event, not a numbered dialogue option.
- Speaker IDs match existing speakers where available. Tamu is an internal speaker ID but the Act I player must see only an unidentified voice. Character/location/prop IDs not in the existing game are proposed, not implemented.
- Outcomes distinguish retained item showing vs. consumption/installation and completion rewards. Preserve previously completed state; do not grant the cell twice.
- Additional Act I and subsequent act drafts can extend this approach. During German editorial review do not translate prematurely. The game still needs both languages in the eventual shared runtime source.

## Handoff to workbench and game

Issues #7 and #8 require the workbench to read the same definitions as the game, including stable line IDs, speaker, text, trigger and source location. The existing text catalogue already uses `lines` with `speaker` and `text`; the minimal door prototype currently uses German/English branches inline in `tools/playtest-p1/doorDialogue.js`. This authoring layout is **not** a proposed permanent parallel runtime format. Once the technical shared-source format is reviewed, migrate approved draft lines, choice references and event relationships into that format, preserve IDs where practical (record unavoidable mappings), add EN, and remove/retire the migrated draft data. The workbench should read the runtime source directly, without copying/importing a second live script, and can link to character cards and design notes. Do not implement a separate rule interpreter or UI here.

The arrival, lower corridor, Cabinet, lift, Core, optional Cabinet echo and Act I reply are drafted; upper-deck beats are still outline material. The Cabinet search grants three explicit loans, and the lift can be unlocked before or after sound calibration. Per-event prose describes persistent state and conditions; optional item-show dialogues and hints are separate from choices. The selected greeting and “Klang einstellen” are owner decisions; other scene details and text are for review. No audio, art, code or production deployment.
