# Glimmer: Adventure roadmap

**Status:** proposal for critical architecture and game-design review; not an implementation specification or approval to deploy.  
**Companion:** [DESIGN-WORKBENCH.md](DESIGN-WORKBENCH.md).  
**Scope:** the generic Glimmer engine and the existing `small-misunderstanding` mission. All technical choices below are candidates unless explicitly described as product requirements.

## 1. Product vision and decisions

Glimmer should evolve from a sequence of voiced hidden-object scenes into a cozy, story-driven hidden-object puzzle adventure (HOPA), combining satisfying searches, exploration, meaningful puzzles and a memorable fictional world. The player should want to discover what happens next, not merely finish another list.

Agreed requirements:

- Keep the relaxed, accessible, no-time-pressure experience. Preserve optional hints and puzzle assistance, and avoid punitive misclicks, artificial waiting or mandatory scoring.
- Keep the main narrative predominantly linear. Allow bounded player freedom in the order of visiting unlocked rooms and resolving tasks. Two or three concurrent destinations are enough; an unrestricted open world and branching endings are not goals.
- Ordinary room visits preserve progress, inventory, solved puzzles and world changes. They must not be confused with replay or restart actions.
- Hidden-object scenes should be visually richer: many plausible distractors, consistent scale, perspective and lighting, partial occlusion, similar objects and different degrees of difficulty. Search rounds can target subsets of a scene; found search objects **always disappear** from the scene. Objects not on the active list may become relevant later. Keep sufficient decorative density after removal. Never accidentally remove or obscure a still-required target.
- Reuse rooms meaningfully, with new tasks and visible persistent changes caused by mechanisms, story events or characters. A rumble, an opened compartment, a cleaning robot or changed lighting can provide the reason to return. No full simulation is required.
- Connect the inventory, hidden-object scenes and puzzles. Players may discover an incomplete puzzle, leave it, find a missing piece elsewhere, return, insert it and solve it. Persist inserted parts and meaningful puzzle progress. Support mouse and tablet-friendly selection/tap; drag-and-drop is an experiment, not a requirement.
- Support ordinary inventory interactions, inspection, combinations, information clues and small multi-room puzzle chains. A puzzle should serve a plausible goal in the story, not feel like an unrelated intermission. Examples: missing switch or LED in a circuit, missing paper fragment in a document, gear in a mechanism, lens or mirror in an optical puzzle. Puzzle assistance should not silently bypass required story dependencies.
- Develop naturally written German dialogue (not literal English syntax or pervasive staccato fragments), distinctive voices, warmth, situational humour and emotional payoff. Keep English supported. The ship is composed, diplomatic and dryly funny; Pip is curious, eager and overconfident; the quieter voice is vulnerable. The existing first-contact premise and emotional reveal are promising, not immutable scene-by-scene instructions.
- Build a larger original universe through inexpensive optional interactions, radio messages, keepsakes and recurring character jokes. The apparent affinity with Iain M. Banks's Culture novels (self-naming sentient ships and witty AI personalities) is an inspiration, not a confirmed affiliation or permission to copy that fictional universe. Use original names and lore.
- Enhance atmosphere incrementally: subtle animation, ambience, satisfying feedback, visible changes, a tangible assembly/progress display, optional secrets and background stories. Consider a journal, replayable dialogue and context-sensitive hints when they solve real usability problems.
- Maintain a reusable data-driven mission format, not mission-specific engine code. Preserve bilingual text, static hosting, offline PWA capability and existing desktop/tablet targets unless explicitly renegotiated.
- Build a lightweight design workbench alongside the game, using the same real content and components. Human review and deterministic content validation are important; **no AI/vision-based visual quality test** for now.

## 2. Current baseline (upstream inspected before this proposal)

The existing Astro/Vue 3 (Options API) project separates pure engine logic (`src/engine/`), reactive state (`src/game/store.js`), UI/screens and mission packs (`public/missions/`). It already has Zod schemas, Vitest content/engine tests, Playwright browser tests, asset generation scripts, voice recordings and word timings. Review the current checkout rather than assuming this snapshot remains accurate.

- `src/engine/progress.js`: `save.room` is both the current sequential index and a completion frontier; room completion requires all items and interactions; the minigame follows completion. `src/game/Game.vue` then automatically advances to the next room.
- `src/game/screens/MissionMap.vue`: existing room cards are a useful UI starting point, but finished-room clicks currently replay rather than simply revisit. `save.js` distinguishes reset/replay, and uses versioned localStorage saves. Islands also read those saves.
- `src/content/schemas.js`: strict room/mission definitions, one optional minigame per room, fixed room order, inventory interactions referencing an earlier item. `tests/content/missions.test.js` enforces 10–12 items per room, unique item IDs, previous-room inventory ordering, complete references, bilingual text and matching audio timings. These assumptions must be deliberately revised for new content, not simply deleted.
- `Room.vue`: image, mask hit-testing, item patches, interaction boxes and existing light/reveal effects. Current patches already remove found objects. Mask geometry and scene cropping must stay consistent with any room changes.
- `Minigame.vue` hosts `conduits` and `tuning`, with an existing skip affordance. It currently treats finishing the minigame at room level. Existing item interactions include the lodestone in the arboretum, lantern bloom at the observation deck, door shim and tuning fork at the core. Reuse these concepts.
- `docs/LEARNINGS.md` describes paint-in/take-out asset generation and manual QA via `tools/check/room_sheet.py`. It records past failures where target objects stood out. Some hand-edited intermediate masks were not reproducible bit-for-bit from a fresh checkout. Check asset scripts and sources before changing pipelines.
- `tools/audio/voice_mission.py` is documented as regenerating changed lines via hashes. Final voice production belongs after editorial approval; existing voice timings must match text, so prototype text can use an isolated/unvoiced test pack or a clearly defined draft path rather than breaking published content checks.
- Read `CLAUDE.md`, `docs/REQUIREMENTS.md`, `docs/DESIGN.md`, `docs/STRUCTURE.md`, `docs/LEARNINGS.md` and `tools/README.md`. Current upstream rules say work directly on main, and main deploys automatically. Our proposed collaboration workflow is different: work in our fork on feature branches; do not touch upstream or main or publish experimental content. Document and agree any fork-specific override before implementation. Confirm deployment isolation including custom domains and service workers.

## 3. Development principles: prototypes first, infrastructure as needed

Do not spend a long initial phase or substantial agent budget building a universal backbone before anyone can play something. Optimize for small, inspectable, playable increments and early human feedback. Do not equate complete infrastructure with product progress.

Five concurrent development pillars (not a mandatory five-agent allocation):

| Pillar | First observable deliverable | Later expansion |
|---|---|---|
| Engine and navigation | Two visitable rooms, progress persists | Minimal declarative tasks/conditions, stable state and compatibility |
| Workbench and QA | Room inspector and direct puzzle launch | Checkpoints, graphs, reviews, change tracking, validation |
| Scene art and hidden objects | One denser playable room, compare alternatives if useful | Multiple search rounds, state variants, polished assets |
| Narrative and sound | One short scene rewritten in natural German, compare readings | Whole mission, original lore, final bilingual voice production |
| Adventure puzzles | One playable incomplete puzzle with an inventory part | Interruption/resume, additional puzzle types, combinations and clues |

Use small independent experiments and temporary fixtures to avoid contention on core engine files. Test a new interaction before generalizing it. Build the minimum shared contract required by the next integrated slice; refactor after feedback when justified. Prototypes may use placeholder art, draft text, a fixed small configuration or temporary adapters, clearly labelled and isolated from production. Do not invent a general scripting language, exhaustive event framework, CMS or elaborate editor on speculation. Prefer existing components, packages and tooling when suitable. Avoid making prototypes a permanent second engine.

For every increment, provide an explicit preview/test route or checkpoint, describe what changed, and identify the concrete design decision human reviewers can make. Define a narrow scope and stopping point for agent work; defer bulk art generation, paid audio regeneration and unnecessary CI runs. No exact budget or sprint duration is agreed; the review should propose sensible limits and acceptance gates.

## 4. Early experiments and integrated vertical slice

The existing space mission is a reference and experiment field from the start, not only a final downstream task. Use a separate draft/demo pack or equivalent isolated preview so the public mission remains playable. Select two existing rooms (workshop and arboretum are candidates) and reuse assets where practical.

Example sequence, intentionally negotiable:

1. Two rooms are accessible through a simple map or exit controls. The player can enter either and return without losing state.
2. In the workshop the player sees an incomplete fabricator circuit; a switch/fuse is missing. They can inspect it, leave and return.
3. A search round in the arboretum supplies the part; it disappears from the image and enters inventory. The workshop puzzle accepts it and remembers insertion. The player repairs the circuit, optionally with a normal hint/skip after prerequisites.
4. A sound or short dialogue announces a change in the arboretum (e.g. a rumble, moving robot or opened cabinet). The change is persistent and visually clear on the next visit.
5. A second search round exposes new targets, including a story clue or paper fragment. Completion gives a small narrative payoff. Preserve the removal of previously found objects even after the room changes.
6. Reviewer can start from the beginning, jump to the incomplete puzzle, test with/without part, jump to the changed room, and inspect assets and state in the workbench. Test state must not overwrite normal saves.

```mermaid
flowchart LR
  W[Workshop: discover missing part] --> A[Arboretum: find part]
  A --> W2[Workshop: insert and solve]
  W2 --> E[Persistent world event]
  E --> A2[Arboretum: changed scene and new targets]
  A2 --> R[Story payoff]
```

This example illustrates dependencies, not a forced navigation path. Try both visit orders, revisits, reload mid-puzzle, consuming a part once, hint/skip semantics, and returning after the event. Assess whether it actually feels better than the existing flow, whether the searches are satisfying, whether clues are understandable without handholding, and whether reviewers can reach relevant points easily. Only then scale the mechanics.

## 5. Technical candidates to evaluate (not fixed solutions)

- Separate active room from unlock/completion state. Use stable IDs for rooms, tasks, puzzle instances, phases, events and assets. Avoid coupling progress to array position. Consider a small monotonic set of completed objectives and explicit prerequisites/effects rather than a full state-machine framework. Derive state where possible rather than store redundant flags.
- Choose an explicit compatibility strategy for old linear packs and existing version-1 saves. Preserve inventory and consumed records, found IDs, seen cutscenes, completion and progress displays; never silently erase normal progress. Separate normal revisit from replay, reset and workbench sandbox. A redesigned mission with incompatible assets may require explicit content-version migration or a separate pack.
- Model only the conditions/effects needed in the slice (e.g. found item, inserted part, solved puzzle, completed task, activate phase/variant, announce event). Ensure effects are idempotent and persisted atomically; avoid re-triggering dialogue or giving duplicates on revisit/reload. Decide whether active search rounds are additive or exclusive and what qualifies for completion.
- Use existing room image layers for small local changes where possible; use edited background variants only when necessary. Variant assets must share coordinate systems or declare distinct mask/box/patch assets. Define layering/occlusion and hit precedence. Check that removal patches never restore other found objects, cover variant changes or expose hidden targets prematurely. Test real screen sizes and touch tolerance.
- Extend the minigame host with an instance ID, prerequisites/slots and persistence only as needed. Distinguish item insertion, puzzle progress and completion. Prefer deterministic seeds and safe reset behaviour. Reuse existing puzzle components and their pure logic.
- Use stable reference checks and simple reachability/consumption analysis for deterministic mission data. A graph with a path to the finale alone does not prove all allowed action orders are safe; test alternate orders and model irreversible choices explicitly. No exhaustive model checker required unless real complexity warrants it.
- Workbench graphs and checkpoints should use the same validated definitions and reducers as gameplay; do not hand-maintain an independent description that drifts.

## 6. Iterations and acceptance gates

These are outcome-based planning stages, not rigid sequential technical phases. The pillars above may progress in parallel, and each gate can be rescheduled or simplified after the review.

| Gate | Deliverables humans can evaluate | Decision |
|---|---|---|
| G0: review | Critical repo-aware review of these documents; scope, risks, simplified alternatives, dependencies and suggested issues | Agree fork workflow, first experiments and minimal contracts |
| G1: first experiments | Improved playable scene; short rewritten dialogue; directly testable incomplete puzzle; minimal inspector; small navigation spike where feasible | Select style, density and interaction approach; reject weak ideas |
| G2: integrated slice | Two-room sequence with persistent navigation, item insertion, state change, second search round and test entry points | Confirm the game loop is enjoyable and understandable |
| G3: expand | Incremental reusable mechanics, richer scene QA, graphs and reviews, additional puzzle prototypes and optional interactions | Approve features one by one, defer weak ones |
| G4: mission redesign | Gradually integrate approved features into the original five-room story; polish graphics, narrative and sound; complete story and asset review | Approve final content before bulk recording/release |
| G5: release | Full end-to-end playthroughs, save/compatibility, bilingual, offline, desktop/tablet checks, release review | Explicit human approval for deployment or upstream PR |

Workbench features should accompany the game features they inspect. The full Workbench, universal engine and all possible puzzle types are **not prerequisites** for G1 or G2. Full mission rewrite and expensive final assets are downstream of playable experiments, but small mission-specific experiments start immediately.

## 7. Quality and collaboration

Keep tests proportionate: use `npm test`, `npm run build`, `npm run test:e2e` per project rules, with focused tests while iterating and full checks before an integration/release step. Verify actual screenshots for visible changes. Preserve existing behavior of the public linear mission unless an approved change explicitly replaces it. Test keyboard/mouse/tablet, layout, reload, missing content, inventory, audio, translations, offline/PWA and isolated preview. For art, review unmarked images with the search list first; overlay masks and inspect removed/changed states afterwards. No automated vision-model QA.

After the independent review and human approval, create GitHub issues with outcome, scope/non-goals, dependencies, preview/checkpoint, acceptance criteria, tests and expected handoff. Assign independent branches/agents when contracts permit; integrate conflicting engine edits sequentially. Proposed milestone labels: planning, first experiments, vertical slice, mechanics, mission redesign, review/release. Do not create a large issue backlog before review. No direct pushes to upstream/main, automatic public deployment, or unapproved paid asset-generation runs.

## 8. Open questions for the review

- What is the smallest integrated slice that demonstrates value using the actual current repo? Can any pillars start immediately without engine changes?
- Which existing requirements (10–12 targets per room, auto-highlight inventory targets, replay behavior, all-voiced playable packs) need intentional updates? Consider 10–12 active targets per round rather than per room, with human-reviewed density; exact counts are not yet fixed.
- How to avoid ambiguous target states, unreachable puzzle prerequisites, duplicate consumables and unsafe room resets?
- Can direct checkpoints be derived from legal progression or authored as validated fixtures, rather than inventing arbitrary inconsistent states?
- What is the least expensive reliable art-variant workflow, and what is the real regeneration cost for masks, patches, audio and bilingual content?
- How to isolate preview builds, test saves and production service-worker caches with static hosting and a fork?
- Where should the minimal workbench live and how do we keep it cheap to build and maintain?
- Which features should be cut, deferred or reordered? Which decisions require human playtesting rather than architecture discussion?

The independent reviewer is encouraged to revise technical proposals, simplify or replace them, propose better experiments and challenge the roadmap against current code. Distinguish agreed product decisions from reviewable implementation ideas. Do not implement game features or open issues until the review has been discussed.
