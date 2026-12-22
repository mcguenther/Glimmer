# Longer searches, changing rooms and layered finds

**Decision proposal for [#21](https://github.com/mcguenther/Glimmer/issues/21).** Reviewed against `dev` at `0adb7ca` on 2026-12-22. Nothing described as proposed here is built, approved or dispatched. No artwork was generated and no runtime file was changed.

## Recommendation

1. **Build one persistent room change first:** the Cabinet after the sound is calibrated, as a second, optional search in the same room. Start with targets that are already painted and a temporary marker. Commission artwork only if the return visit is worth playing.
2. **Keep every active list at 12 targets or fewer.** Reach 12–16 or more finds per room through a second search, not through one long list.
3. **Allow static partial occlusion now** as an art rule. It needs no engine change.
4. **Defer movable covers** until the room change has been played. They are feasible with a small engine extension, but no shipped picture contains a hidden object to reveal.

The compact echo that exists today (one winding key) remains the fallback at every step.

### Owner decisions, 2026-12-22

| # | Decision |
| --- | --- |
| 1 | The changed Cabinet is the first experiment. |
| 2 | The [10–12 items rule](REQUIREMENTS.md#content) counts per room state, not per room. |
| 3 | The spare Cabinet targets go to the second search, not to a longer first catalogue. |
| 4 | New artwork should be tested soon, starting with the schematic corridors. A local Codex installation is the suggested tool. |

These decisions do not dispatch any ticket.

### Still open

| Question | Proposal |
| --- | --- |
| The second search has four existing targets. Does the minimum of 10 apply to it at release? | Accept four in the preview. If the search is kept, ticket D adds painted targets or the owner grants an exception. |
| Which corridor is painted first, and with what limit? | Lower corridor, at most three image generations, then review. |
| Is changed Cabinet artwork worth producing? | Decide after playing ticket A. |
| Is a movable cover worth producing? | Decide after ticket A. |

## What exists today

| Area | Finding | Source |
| --- | --- | --- |
| Finds | Stored once per room as a list of item IDs. Collected items stay removed on revisits. | [roomVisit.js](../src/engine/roomVisit.js) |
| Room change | One hard-coded case: when the tuning puzzle has a result, `roomForVisit` adds a single `echoItem`. The saved-run loader repeats the special case. | [roomVisit.js](../src/engine/roomVisit.js), [runs.js](../tools/playtest-p1/runs.js) |
| Completion | Always means "every item currently in the room". There is no notion of two separate searches. | `allItemsFound` in [progress.js](../src/engine/progress.js) |
| Gating a find | An interaction can `unlock` an item (`dark-corner` frees the prism). It always consumes an inventory item. | [progress.js](../src/engine/progress.js), [schemas.js](../src/content/schemas.js) |
| Rendering | One background, then one removal patch per found item in list order. No picture layer for a changed state. | [Room.vue](../src/game/screens/Room.vue) |
| Hit priority | An exact hit beats a near miss. Within each group the first item in the list wins, not the topmost or nearest one. | [hitTest.js](../src/engine/hitTest.js) |
| Artwork tool | Paints all items "fully visible, none overlapping", removes them and derives masks and patches from the difference. Export deletes the room's item folders and overwrites its scene. | [paint_room.py](../tools/images/paint_room.py) |
| Artwork sources | Raw images and hand-edited label caches are not in the repository. Shipped rooms cannot be re-exported from a fresh checkout. | [LEARNINGS.md](LEARNINGS.md#round-7-qa-fixes-for-masks-and-room-completion) |

### Measurements

Taken from the shipped assets and the running builds with throwaway scripts. Browser results are emulated Chromium, not real devices. Nobody judged the pictures by eye for this document.

**List length.** The mission screen was tested at eight window sizes in both languages with real item names. The adventure preview was tested at six sizes in English.

| Active targets | Mission screen, mouse | Mission screen, touch 1180×820 and 1024×768 | Adventure preview |
| --- | --- | --- | --- |
| 4 and 10 | Fits | Fits, 44 px rows | Fits, 52 px rows |
| 12 | Fits, except that the side list scrolls at 2560×1080 in English | Fits, 44 px rows | Two entries fall outside the bar at most sizes. Rows shrink to 35–39 px |
| 14 | Side list scrolls at some sizes | Scrolls; 6–9 entries start outside the bar | Not measured |
| 16 | Side list scrolls at all four 16:9 sizes | Scrolls; 8–10 entries start outside the bar | Up to six entries outside the bar |

The preview bar is fixed to five columns and two rows, so **10 is its current limit**. Twelve is the limit of the mission screen on tablets.

**Overlaps.** Some shipped neighbours already overlap. Collecting one paints background over part of the other:

| Room | Collecting | Clearly changes this share of the neighbour's mask area |
| --- | --- | --- |
| Cabinet | `ship-in-bottle` | 19 % of `chess-knight` |
| Cabinet | `chess-knight` | 10 % of `ship-in-bottle` |
| Core | `old-name-plate` | 15 % of `beach-pebble` |
| Core | `beach-pebble` | 6 % of `old-name-plate` |

Smaller effects exist with `polishing-cloth`. Masks can include some background, so a person must check how visible this is. It affects the current mission as well as any larger search.

**Rules.** Direct calls to the engine showed:

- If a second search opens before the first is finished, the first search's reward is withheld until both are complete. This cannot happen on today's route, but any general solution must avoid it.
- Asking for a hint about an uncollectable item silently points to a different item.
- A tap on the visible edge of a gated item can select a neighbour within the 18 px touch tolerance.
- An interaction without a required item is recognised as usable, but the state change is rejected because nothing can be consumed.

## Longer searches

| Size | Use | Difficulty and readability | Art and authoring |
| --- | --- | --- | --- |
| 3–4 | Tutorial or one clear task | Quick. Needs a story reason or it feels like an errand. | Existing targets suffice. |
| 8–12 | Regular search | Room for easy, medium and hard finds. Fits the mission screen. The preview needs a layout change above 10. | Core can grow from 3 to 8 with existing targets, subject to the overlap fix. |
| 12–16+ | Large composition | More scanning and more list reading. A flat list breaks the tablet layout from 14. | Usually a new painting. Every new target needs a mask, patch, sprite, icon and two names. |

These sizes are editorial guidance, not release requirements.

**Ways to reach a larger total**

| Option | Assessment |
| --- | --- |
| One flat list of 12–16+ | Rejected for now. It scrolls on tablets, against the [no-scrollbar rule](REQUIREMENTS.md#room-screen). |
| One picture, list revealed in waves | Feasible, but the player gets no story reason for the next wave. Keep as an alternative. |
| **Two searches in one room, separated by a visible change** | **Recommended.** Each list stays short, and the change gives the return a purpose. |

**Spare painted targets.** Counts compare the shipped rooms with the [Act I draft](stillgrund-script/act-i.de.json).

| Room | Painted | Used in Act I | Spare, after known reservations |
| --- | --- | --- | --- |
| Cabinet | 12 | 7 | `starflower`, `pocket-orrery`, `chess-knight`, `ship-in-bottle`. `brass-bezel` is left out because it is the old mission's lens part. |
| Core | 10 | 3 | `toy-rocket`, `polishing-cloth`, `beach-pebble`, `childs-drawing`, `old-name-plate`. `thank-you-letter` and `mounting-ring` stay reserved. |
| Arboretum | 11 | 5, plus the bloom as a gift | `painted-snail`, `birds-nest`, `dragonfly`. `garden-gnome` is reserved and `seed-crystal` is locked. |
| Workshop | 12 | 7 | `spirit-level`, `sorry-card`, `chipped-teacup`. `blueprint-roll` is reserved. `door-shim` is left out because it belongs to the old mission's Core door. |
| Observation Deck | 12 | 1 | Eleven, but this scene is meant to stay a single targeted find. |

## Persistent room changes

| Option | Benefit | Cost and risk |
| --- | --- | --- |
| A. Keep the single echo item | Already works | One find. No visible change to the room. |
| **B. Same picture plus a local picture layer and a second target set** | **Recommended.** Existing masks and removals outside the layer stay valid. Works with a temporary marker before any art exists. | Needs a small general rule for search sets. The layer must not cover unfinished targets or later evidence. |
| C. Second full background | Largest visual change | Every surviving target needs new masks and patches. Image edits shift about 20 % of all pixels slightly, so old patches would not match. Adds about 0.6 MB of scene images. |
| D. Second room ID | Simple to render | Rejected. It duplicates the room, its finds and its navigation. |

Option B composites only the changed region onto the original scene. The pipeline already does this for single items to avoid drift.

### Concept: Cabinet after the resonance

This assesses the shelf example from [`stillgrund.expansion.cabinet-resonance`](stillgrund-script/act-i.de.json). It is a good first case: the cause is established, the player already has a reason to return and nothing depends on it.

- **Trigger.** The sound is calibrated, whether solved or assisted, **and** the first Cabinet search is complete. The second condition always holds on the drafted route because Register lends the tuning fork only after that search. State it anyway to protect rewards.
- **Appearance.** With art: the sorting shelf has rolled a little, drawers stand open and small objects lie in the tray. In the first experiment: a temporary marker only. Existing objects have not moved, so the preview must not claim they have.
- **Targets.** `music-box-key`, `starflower`, `pocket-orrery` and `ship-in-bottle`. Add `chess-knight` only after its overlap is fixed. With art, some targets may be replaced by new ones in the drawers.
- **Ending.** Finding the winding key plays the existing name anecdote straight away, as today. The other finds are a bonus and never block it.
- **Optional.** Lift, transmitter, both repair routes and Act II evidence do not depend on this search.

**State rules**

| State | Behaviour |
| --- | --- |
| Room identity | Remains `cabinet` with one list of finds. |
| Which state is shown | Calculated from saved facts that never reverse: calibration result and first-search finds. No separate flag that could disagree with them. |
| When it appears | On entering the room. It never changes while the player is searching. |
| Earlier finds | Stay removed, never return to a list and cannot be collected again. |
| First search | Its completion counts only its own targets. The second search cannot reopen it or hold back its reward. |
| Loans and inventory | The fork, monocle and lodestone are granted once by Register's dialogue. The second search grants no inventory item. |
| Installed and used items | Unchanged. A used loan still counts as received. |
| Quest flags | Announcement and anecdote play once on their own. The anecdote stays replayable. |
| Leaving midway | Partial finds persist. The room reopens in the same state with the remaining targets. |
| Reload and checkpoints | The loader replays the first search, then calibration, then the second search. It rejects second-search finds without calibration. |

**How it could be described in data.** Illustrative only; ticket A decides the format.

```json
{
  "searches": [
    { "id": "stillgrund.cabinet.catalogue", "targets": ["tuning-fork", "lodestone", "monocle", "quill", "clockwork-beetle", "fossil-shell"] },
    { "id": "stillgrund.cabinet.resonance", "targets": ["music-box-key", "starflower", "pocket-orrery", "ship-in-bottle"],
      "after": { "search": "stillgrund.cabinet.catalogue", "puzzle": "solved-or-assisted" } }
  ]
}
```

## Layered finds

| Option | Assessment |
| --- | --- |
| **Static partial occlusion** | **Recommended as an art rule.** An object peeks out from behind scenery. The mask covers only its visible part, and one tap collects it. Works today. |
| **Movable cover** | **Recommended later.** Tapping a cloth or lid moves it aside for good and reveals a target. Extends the existing `unlocks` rule. |
| Collecting one target reveals another | Possible, but it ties the hidden target to list order and makes the first find feel compulsory. |
| Dragging or physics | Rejected. Difficult on touch, out of scope and unnecessary. |

**Static occlusion rule.** Enough of the object must show to recognise it by name. Flag for human review any visible part with a short side under 69 scene pixels, the smallest shipped target (`paper-crane`, about 26 px on a 1024 px wide scene).

**Movable cover behaviour**

- A visible clue is mandatory: a corner, a glint or a bulge. The player never has to tap at random.
- One tap or click moves the cover. A second tap collects the target. There is no drag and no hidden timing.
- The cover is an interaction without a required item. Its use is saved like any other, so it stays moved after a revisit or reload.
- Priority under the pointer: collectable target, cover, still-hidden target, miss. A tap on the peeking part moves the cover.
- The hidden object's name is in the list from the start. A hint for it points to the cover until it has moved.
- One cover hides one target. No stacks.
- The cover's patch must show the hidden object, and that object's patch must show the empty background. The removal tool can produce both pictures in sequence, but export currently uses one final background for all patches.

**Visual risks.** Mismatched light or shadow where the cover was, cut edges from tight masks and overlapping patches. Review all four combinations of cover and target, at both image sizes.

## Costs and uncertainty

| Work | Known | Uncertain |
| --- | --- | --- |
| Cabinet experiment without art | No generation cost. Touches engine, preview loader, bar and tests. | Whether four targets and a marker justify the return. |
| Changed Cabinet artwork | A 2K image cost about $0.055. The five shipped rooms recorded $0.17, $0.26, $0.29, $0.33 and $0.45 in total. | A local layer probably lands in the same range, about $0.11–0.45. Current prices were not checked. Manual mask work and review are the larger cost, and nobody recorded that time. |
| Working from shipped images | The published 2752×1536 scene is available. | It is a compressed WebP, not the original. Quality after another edit is untested. |
| Movable cover | Small extension of existing rules. | Needs new art and an export change. Discoverability is untested. |
| New spoken lines | None needed for the experiment. | Register's lines in the draft are concept text and need approval, both languages and later recording. |

## Smallest experiment

**Ticket A, in the isolated preview, with existing art.** Compare it with the current one-key echo.

It succeeds if, in the owner's playtest:

- the player can say what changed in the Cabinet and why;
- the player returns without being told where to go beyond the normal cue;
- the second search feels like a new discovery, not leftover tidying;
- no earlier find reappears, and no reward is missing or duplicated.

If the return feels like an errand, keep the single echo item and stop. If only the visible change is too weak, consider the artwork in ticket D.

## Proposed implementation tickets

Drafts for owner review, not filed as issues. All stay in the preview: no `main`, deployment, story rewrite or recording.

**Order:** B, C and F are independent. F can run alongside A and shows whether Codex suits ticket D. A follows [#28](https://github.com/mcguenther/Glimmer/issues/28), which owns Register's loans and the compact echo. D and E each need a positive result from A and separate approval. A, B, E and F touch shared files and need coordination with other agents.

### A. Return to a changed Cabinet with a second search

**Goal:** After calibrating the sound, the player finds the Cabinet visibly marked as changed and can complete a short optional search there.

**Depends on:** #28 and dispatch by the owner.

- [ ] After solved or assisted calibration, entering the Cabinet shows a persistent temporary marker and a list with only the second search's targets.
- [ ] All state rules above hold after leaving midway, revisiting and reloading.
- [ ] The first search grants its loans exactly once and never waits for the second search.
- [ ] The winding key plays the existing anecdote. Skipping the whole search blocks neither repair route nor later evidence.
- [ ] Search sets and their conditions come from preview data. The engine contains no Cabinet-specific ID, and the old echo special case is gone.
- [ ] The compact echo can be restored by changing data only.
- [ ] Hints, counter and list agree on the active targets. Mouse, touch, muted play, DE and EN are covered.
- [ ] Saves with contradictory finds are rejected without overwriting them.

**Out of scope:** new art, new dialogue, the production mission and its save format.

### B. Comfortable searches with up to 12 targets in the adventure preview

**Goal:** A regular search of 8–12 targets is readable and tappable without scrolling.

**Depends on:** owner approval of the longer target list, for the Core change only.

- [ ] Lists of 4, 8, 10 and 12 fit the bar in DE and EN at 1280×720, 1440×900, 1920×1080, 2560×1080, 1180×820 and 1024×768.
- [ ] Touch targets are at least 44 px high. No name is cut off, and the picture does not shrink against today's layout.
- [ ] If approved, the Core search grows from 3 to 8 existing targets. Reserved objects stay inactive.
- [ ] An owner playtest compares the short and longer Core search.

**Out of scope:** lists above 12, new targets and changes to the production bar.

### C. Collecting an item leaves its neighbours intact

**Goal:** Removing one object never erases part of another that is still in the scene.

- [ ] A repeatable check reports overlapping masks and patches with the affected area for every room.
- [ ] The Cabinet and Core pairs listed above look correct in either collection order and after both are collected, at both image sizes. A person confirms this.
- [ ] Items remain fully collectable and no ghost pixels appear.
- [ ] Fixes use shipped images only, without paid generation or a full room re-export.

**Out of scope:** repainting rooms.

### D. Artwork for the Cabinet after the resonance

**Goal:** The changed shelf, open drawers and tray are visible in the painting and match the original scene.

**Depends on:** positive review of A, C for the overlap check, and **explicit approval of a spending limit**.

- [ ] The changed region is delivered as a separate layer with its own masks, patches, sprites and icons. Original room files stay untouched.
- [ ] The export writes to an isolated folder and cannot delete or overwrite shipped assets.
- [ ] The layer covers no earlier removal in a way that brings an object back, and no object reserved for Act II.
- [ ] Prompts, actual cost, source images and assignments are kept so the layer can be reproduced.
- [ ] A person finds every target in the unmarked picture and confirms style, scale and light before it replaces the marker.

**Out of scope:** a second full background, other rooms and new voice lines.

### E. Uncover a hidden object by moving something aside

**Goal:** The player notices a clue, moves one cover and collects what was underneath.

**Depends on:** owner approval after A, and approved art for one cover and one target. A temporary shape may serve for the interaction test.

- [ ] The behaviour listed under "Movable cover" works with mouse and touch, including taps near the cover's edge.
- [ ] The target cannot be collected early. The cover stays moved and the target stays collected after a revisit and reload.
- [ ] A hint for the hidden target leads to the cover, then to the target.
- [ ] No inventory item is consumed or granted by moving the cover.
- [ ] All four visual combinations are correct at both image sizes.
- [ ] In a playtest without help, the player finds the cover through its clue, not by tapping everywhere.

**Out of scope:** dragging, stacked covers and use in more than one room.

### F. A painted lower corridor instead of the schematic drawing

**Goal:** The lower corridor looks like part of the same ship as the five painted rooms, and the owner can judge whether Codex is a suitable image tool.

**Depends on:** a local session with Codex installed and signed in, and owner approval of the generation limit. Follows the [art direction](STILLGRUND-ART-DIRECTION.md), which so far allows a single draft of the arrival vestibule. The owner now prefers the corridors.

- [ ] At most three generations produce one 16:9 draft with two doors, the lift and room for the ship's speaker. It contains no lettering.
- [ ] The owner compares the draft with the existing rooms **before** it is built into the preview.
- [ ] Doors, lift, signs and dialogue anchors line up with the painting at all supported window sizes, with mouse and touch.
- [ ] Locked, open and resonating states stay readable. The SVG remains available as a fallback.
- [ ] Actual pixel size, prompt, tool, usage and rejected attempts are recorded. Drafts stay out of the repository.
- [ ] One extra test edit checks whether Codex can change a small region and leave the rest of the picture unchanged. Ticket D depends on that.

**Out of scope:** the upper corridor, the arrival vestibule, hidden objects and production release. The three scenes share one drawing today, so each needs its own follow-up decision.

## Fit with existing tickets

| Ticket | Relationship |
| --- | --- |
| [#13](https://github.com/mcguenther/Glimmer/issues/13), [#14](https://github.com/mcguenther/Glimmer/issues/14) | They own the Workbench views. No extra Workbench ticket is proposed. |
| [#28](https://github.com/mcguenther/Glimmer/issues/28) | Delivers the first Cabinet search, loans and compact echo. It should not wait for this work or absorb it. |
| [#29](https://github.com/mcguenther/Glimmer/issues/29), [#18](https://github.com/mcguenther/Glimmer/issues/18) | Unaffected. The Core letter and other Act II evidence stay reserved. |
| [#35](https://github.com/mcguenther/Glimmer/issues/35) | The right place to approve any new Register lines. |

**Authoring IDs for #13 and #14**

| Concept | Existing ID | Status today |
| --- | --- | --- |
| Room | `cabinet` | Implemented |
| Trigger | `stillgrund.core`, event `sound-ready` | Drafted. The preview uses the tuning result. |
| Compact echo | `stillgrund.cabinet.echo` | Drafted ID. The equivalent P5.2 find is implemented and part of the validated run. |
| Room change and second search | `stillgrund.expansion.cabinet-resonance` | Planned. `stillgrund.cabinet.resonance` is a proposed new search ID. |
| Longer Cabinet catalogue | `stillgrund.expansion.cabinet-catalogue` | Planned. Competes for the same spare targets. |
| Larger Core search | `stillgrund.expansion.core-search` | Planned |
| Picture layer | None yet | Planned. Show "no asset" until ticket D delivers one. |

A concept stays **planned** until its search exists in the game data. It becomes **implemented** then, and **verified** only when a recorded legal run has passed through it. The Workbench should derive the last two from game data and traces, not from a hand-set label.

**Conflict to resolve:** the [story flow](STILLGRUND-STORY-FLOW.md#7-rooms-as-changing-places-not-new-levels) currently plans "no extra full-room search" for the Cabinet. This proposal adds a short optional one. The owner chose the second search, so the story owner should update that line. The requirements document also needs the clarified wording from decision 2.
