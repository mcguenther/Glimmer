# Glimmer adventure roadmap

> **Status:** historical plan. Steps 1–4 of the playable increments are built in the preview; current work is in the
> GitHub tickets ([#28](https://github.com/mcguenther/Glimmer/issues/28),
> [#29](https://github.com/mcguenther/Glimmer/issues/29), [#18](https://github.com/mcguenther/Glimmer/issues/18)).
> The principles, technical contract and review method still apply.

**Review proposal for the fork** · Based on `mcguenther/Glimmer@1d6225e` (`docs/adventure-roadmap`).
[Design workbench](DESIGN-WORKBENCH.md) covers preview isolation, checkpoints and review handoff.
This review changes planning only. The experiments, limits and decision thresholds below await human agreement.

**First decision — is a detour worth taking?** Let a player hear what the ship needs, find the silver tuning fork in the cabinet and bring it to the song console in the core. Watch whether they choose to leave, know where to go and care what happens when they get back. The game already has both rooms, the item, the interaction, the dialogue and a related puzzle. A new workshop fuse, painted scene, editor and generalized quest system would each delay the first answer.

## What stays

- A cozy, accessible hidden-object puzzle adventure for desktop and landscape tablets. No timer, punishment for misses, compulsory score or progress tied to audio. Keep optional help, tap selection, visible feedback and a way past difficult puzzles.
- A mostly linear emotional arc with two or three meaningful destinations at a time. A visit preserves finds, inventory, inserted parts, puzzle progress and changes to the world. Every found search object disappears. A later search must leave earlier removals intact.
- A reusable data-driven engine, static hosting, offline PWA capability, English and idiomatic German. The current five-room mission remains playable. Review art and story with people. Use deterministic checks for content integrity and no AI vision scoring.
- An original first-contact story. Keep the ship's dry composure, Pip's overconfidence and the quieter voice's vulnerability. The player helps someone feel ready to sing. An imperfect song can succeed. Let discoveries carry that idea before adding lore, collectibles or a journal.

[Owner requirements](REQUIREMENTS.md) remain binding for the released game. In particular, keep 10–12 items per room, the inventory glow or other-room message, named helper targets, map replay, restart and confirmed start-over. Preserve layout, localized routes and the finds shelf. A shorter active list and separate Visit control below are proposed experiments in an isolated preview. Neither changes those requirements. Agree any production exception with the owner and update requirements and tests together.

## Findings from the repository

| Evidence at the reviewed revision | Consequence |
| --- | --- |
| [Cabinet](../public/missions/small-misunderstanding/rooms/cabinet/room.json) supplies `tuning-fork`. [Core](../public/missions/small-misunderstanding/rooms/core/room.json) already has `song-console` and `tuning`. It also needs a workshop shim for `core-door`. | Reuse the first chain. Including the whole core would strand players without the shim. Exclude that door, its locked ring and all other unrelated dependencies from the experiment. Keep the finale out of the preview. |
| [Progress](../src/engine/progress.js) uses `save.room` for both position and finished count. [Room](../src/game/screens/Room.vue) schedules completion after all items and spots. [Game](../src/game/Game.vue) then runs the minigame, leave scene and next room. [Map](../src/game/screens/MissionMap.vue) replays finished cards. | Unlocking cards alone cannot support revisits. Keep the linear flow intact. Give the preview its own choice of destination and explicit goal. Prevent the completion timer and automatic advance from taking control. |
| [Store](../src/game/store.js) trusts its caller. Calling `useInteraction` directly without the fork marks the spot used. After valid use, [resetRoom](../src/engine/save.js) on the cabinet drops the spent fork record but leaves the core spot used. | These are reproducible direct calls, outside the intended linear UI. Guard actions at the state boundary before allowing alternate orders or checkpoints. A room-local undo cannot safely reverse downstream effects. |
| [Content tests](../tests/content/missions.test.js) check earlier sources and sets of needed items. Two spots can require the same single-use item and still pass those checks. [Schemas](../src/content/schemas.js) are strict, while puzzle config is free-form. | Keep linear checks. Validate the preview separately, with one consumer per expendable item, unique spot IDs per room, explicit puzzle inputs and tests of both orders. |
| The [text files](../public/missions/small-misunderstanding/text/) hold 104 lines with recordings in English and German. Only 73 distinct IDs occur in cutscene line lists or interaction `lineWithout`/`lineDone` fields. | Audit the remaining 31 per language for reuse. Try `core.clue-wing` or `core.minigame-done` in context. A matching MP3 and timing file proves neither that the line triggers nor that it fits. |
| [Home](../src/views/HomeView.astro) and [play routes](../src/pages/play/%5Bmission%5D.astro) enumerate the collection. [Astro](../astro.config.mjs) reads every mission folder. | `status: draft` relaxes some tests but provides no isolation. Keep experiments outside the public pack and production build. See [preview boundary](DESIGN-WORKBENCH.md#preview-boundary). |

**Verified baseline.** In a disposable Chromium test with a staged v1 core save containing the fork, two taps on the console consumed it once. The light survived reload and Continue. The room stayed open because its other tasks remained. This verifies the existing UI interaction only. Free travel, puzzle resume and player enjoyment remain untested.

## Playable increments

Each step answers one question. Hand over a runnable revision, a clean start, a short description of the one change and the question below. Names in backticks are proposed preview entries. Run the human review **before** starting the next row.

| Step | What a person can try | Decision and fallback |
| --- | --- | --- |
| 0 · Reference | Play a current search and observe inventory help. Use a short facilitated comparison of the existing fork and console in separate test sessions if a full run is impractical. Read the console exchange aloud. | Record what already feels satisfying and where help gives away the answer. A staged comparison cannot measure unprompted navigation. |
| 1 · First playable, `start` | Choose either of two rooms, leave freely, find and use the fork, see the console light up and hear the ship respond. One sitting, real masks, patches, inventory and hints. | Does returning feel purposeful? If people merely clear lists, change the clue or the reason to leave once. If it still feels like an errand, keep guided linear travel and try the same exchange there. |
| 2 · Puzzle, `inserted` | Open the incomplete console, insert once, tune the song or take assistance. Leave halfway and reload. Reopen with the same target and slider positions. Hear the small voice react. | Does tuning add agency to the story? If it interrupts the moment, keep the insertion and response, cut tuning from this beat and compare again. |
| 3 · Consequence, `echo` | A cabinet keepsake resonates in response to the song. A persistent local light and a text cue invite a return. A short second search ends in a memory. | Can players explain what changed and why they went back? If the return adds travel alone, deliver the memory at the console. Keep the shorter version as the comparison. |
| 4 · Transfer | Try a second, different chain using `lantern-bloom` → `dark-corner` → `focusing-prism`. Compare one denser scene with the accepted search. | Extract only rules shared by both chains. Decide whether richer art, more puzzle types or more destinations merit their cost. |
| 5 · Mission and release | Integrate approved beats into the five-room arc one at a time. Review both languages, then record approved changes. Play through from a fresh start and a prior save. | Separate human decisions for story lock, paid production and release. A successful prototype grants none of these. |

### First playable in detail

Use an isolated selection of the existing rooms defined in data. Start with a simple goal such as helping the ship find its pitch. Offer two named destinations and a visible way back. Do not play the normal intro or room transitions that direct players to other rooms or spoil the reveal.

- **Core first.** The player can inspect the console empty. The existing `core.song-console-without` explicitly names both part and room. Keep this explicit clue for the first run. Observe whether players can find the console itself. A compact, persistent objective survives a missed line. No mandatory cutscene or wait.
- **Cabinet first.** Allow the fork immediately alongside two incidental finds such as `quill` and `monocle`. Taking it should explain its purpose. The player can leave before clearing the list. Keep selection feedback, including the other-room message. Filter out the unrelated lodestone.
- **Return.** Select the fork and tap the console. Consume it once, leave the spot lit and play `core.song-console-done`. Keep `prototype-wing` as an optional core find. Pip's existing reaction is the first cut if connecting a new line trigger takes extra work. The first test ends at the working console, even with finds outstanding. Allow revisits after that point.
- **Scope limit.** Real search and interaction in both rooms, one open spot, one consumable, no new artwork, paid voice, puzzle host changes or reload guarantee in step 1. Label the session as temporary. If wiring the real room blows the cap, stop at a facilitated walkthrough using the existing scenes. Record the missing behavior and revise the estimate. A walkthrough cannot pass step 1.

### Testing the added value

**Puzzle.** Keep the same objective and rooms. [TuningGame](../src/game/minigames/tuning/TuningGame.vue) shows a wave and a percentage. Moving its sliders does not play a melody. Watch for players trying to reach 100% despite the existing tolerance. Let a close match succeed, then try the quieter voice's reaction. Ask what the player believes they just did for the ship. If the visual match feels abstract, try a short existing sound on success before budgeting for interactive music.

**Return.** Try the existing `music-box-key` as a new **search target**, with a brief memory of a past performance such as `shard.name`. It is already painted into the scene. Make the new significance clear through a response from the keepsake. Avoid dialogue claiming that the key just appeared. Check the memory for premature disclosure. A repeated hint or a visible destination cue must work with sound off and reduced motion.

Do not infer search quality from three targets. Later, compare one full-size room at the current count with a single denser treatment. Keep names and difficulty mix comparable, vary one factor and alternate first exposure across people. Look for plausible scale, shadows and partial occlusion, misleading duplicates, remaining density after removal and whether players hunt by meaning or by spotting a pasted-in object. Optional jokes and world details should reward curiosity without becoming chores.

## Human review and spending limits

**Suggested limits for discussion.** These are stop points for review. They do not predict completion or authorize spending. Count parallel work against one shared allowance. Start with up to one person-hour for the reference, one developer-day for the first playable and one additional developer-day each for steps 2 and 3 only after a positive decision. Count integration and debugging. Log actual agent usage or cost separately where available. Do not treat parallel sessions as free. At half the allowance show the smallest working path or name the obstacle. At the limit return evidence, remaining risk and a smaller alternative. No automatic extensions.

1. Recruit three fresh players where possible, including a casual hidden-object player and a landscape tablet user. Use short sessions of about 10–15 minutes, with no in-game countdown. If only the owner is available, mark results provisional. Budget a separate hour for observation and synthesis per round.
2. Start clean with overlays off. Give the goal, then stay quiet. Note the first destination, first voluntary departure, inventory use, dead ends, repeated taps and help requested. Distinguish built-in cues from moderator intervention. Ask afterwards what changed, why they returned and what they would do next.
3. For step 1, aim for at least two of three reaching the lit console without moderator directions and explaining the trip. Record whether they enjoyed it separately. A direct spoken answer tests following directions. To test inference, change only that cue in a later unvoiced run. Record cabinet-first successes separately since those players may never make a return trip. If nobody starts in the core, run a separate core-first trial before drawing conclusions about backtracking. Exercise both orders in QA.
4. For steps 2 and 3 use the same small-sample rule for explaining the puzzle's purpose and recognizing the changed room respectively. Compare each addition to the prior shorter build. Alternate presentation order, and record prior exposure. Never count a checkpoint run as discovery. Use these small samples to choose the next experiment. They cannot establish a population success rate.
5. The owner records **keep, revise once, simplify or drop** with an observation and the next question. A reproducible dead end, lost progress within the promised scope, or leak into a normal save stops expansion regardless of votes. Fix and replay the failing path. If comprehension is good but the activity feels tedious, prefer the shorter version.

**Parallel work that pays for itself**

| When | One integration owner | Safe independent work and handoff |
| --- | --- | --- |
| Before the first preview | Freeze the room, item, spot and line IDs above. Own the preview entry, store boundary, room navigation and checks. | A reviewer recruits players and records the reference. An editor reads the existing DE/EN exchange and suggests at most one alternate cue. Art review can use existing sheets. Hand back notes keyed by ID. |
| After step 1 | Own the puzzle host, state transitions and persistence together. | With the input values fixed, another contributor can test the existing tuning logic and draft expected action sequences. Keep browser review on a pinned build. |
| After the puzzle decision | Integrate one consequence and its target list. | Inspect one local lighting treatment and one memory reading independently. A workbench improvement can proceed if review time justifies it and it needs no competing game edits. |

Default to one active implementation and at most one bounded supporting task. Share a revision and example action path first. Serialize edits to `Game.vue`, `Room.vue`, store, schemas and the same mission files. Integrate and replay both paths before widening scope. When waiting for feedback, stop speculative work. Defer a general event language, combination matrix, drag-and-drop, simulation, new puzzle library and campaign-wide graph until a specific approved interaction needs them.

### Media budget

Spend zero on generation through step 3. Count retries, manual cleanup, translation, retesting and review time alongside API charges. [Learnings](LEARNINGS.md) and [tools](../tools/README.md#paint-in-rooms-preferred) report roughly USD 0.17–0.45 for historical paint-in image calls per room. This excludes labor and is no current quote. For a later approved art trial, price one room plus one retry first. Stop for inspection before any batch.

Before recording, list changed IDs, characters including voice prefixes, languages, current rate and retry ceiling. Obtain a cost limit first. [voice_mission.py](../tools/audio/voice_mission.py) checks files and hashes of spoken text, voice, filter and model. It proceeds to paid calls after printing counts. Estimate offline, then use narrow language and line selections. Recheck timings and listen in context.

## Smallest technical contract

**Step 1 · Travel and insertion.** Keep mission-specific IDs in the preview definition. Reuse the current renderer, pure hit tests and inventory rules. Select rooms by stable ID, with a separate current location. Both are open. Derive success from the used console. Validate the selected item, ownership, active room and unused spot on every action, including direct calls. Commit use, inventory removal and consumed history together. Duplicate input, wrong parts and late callbacks from a previous room must have no effect. Visits never invoke replay, reset or `finishRoom`. Use one session reset with confirmation.

**Step 2 · Puzzle and resume.** Extend the same transition logic with one named puzzle instance. The used console is the insertion record. Keep it through puzzle reset. Store only current values, the fixed configuration identity and a result of solved or assisted. [Tuning](../src/engine/minigames/tuning.js) randomizes missing inputs. Supply all three start and target values, persist changes from [TuningGame](../src/game/minigames/tuning/TuningGame.vue) and restore unsolved values without regenerating the puzzle. A seed can reproduce the initial [conduits](../src/engine/minigames/conduits.js) board. It cannot restore turns or configure tuning. Save success when it occurs, before Continue.

[Minigame](../src/game/screens/Minigame.vue) currently exposes Skip after 20 seconds, emits the same completion for Continue and Skip and auto-completes unknown types. Reject unknown configurations in the preview. Require insertion even for assistance. Test immediate optional help in the preview. Never let a timer, load failure or skip supply a missing part.

**Step 3 · Persistent change.** Derive the changed cabinet and extra target from the puzzle result. If tuning is cut, use insertion as the trigger instead. Add the new target to any remaining first-round targets. Previously found items stay removed. Define the ending by the key and its story prerequisite, independently of incidental finds. Keep a separate seen marker for a one-time announcement. Save the outcome and availability together, then present the cue. A reload must preserve the change even during the cue. Keep a readable reminder available.

Keep the full scene geometry separate from the active list. [Room](../src/game/screens/Room.vue) currently uses `room.items` for patches, masks, list and counts, while [Game](../src/game/Game.vue) computes cropping from item and spot boxes. Simply swapping arrays can restore objects or shift the scene. Use stable geometry across visits, render all prior removals and apply a non-interactive light above them. Derive counts, hint candidates, hits and locked-item responses from the same eligible IDs. Preserve exact-hit priority and test tolerated hits near hotspots. When no local action is possible, help should name a useful destination. Inspect both scene sizes and touch input using the [workbench checks](DESIGN-WORKBENCH.md#room-and-asset-review).

### Compatibility and verification

- Use a separate, versioned preview save from step 2. Validate content revision and state on load. Persist each accepted transition in one document. Show a session-only warning if storage fails. Reject incompatible checkpoints without rewriting anything. No room rollback in this experiment. Keep explicit replay and restart in the linear game.
- For an incompatible release prefer a separate adventure pack ID with the original still playable. [save.js](../src/engine/save.js) returns a fresh save on unknown versions. Reusing the key risks overwriting progress. In-place replacement needs an approved migration, retained original and tests for partial, consumed, replayed and finished saves, seen scenes and puzzle outcomes. Check [Continue](../src/islands/ContinuePlaying.vue), [progress](../src/islands/MissionProgress.vue) and [finds](../src/islands/FindsShelf.vue) against both formats. They read saves directly.
- At each increment test legal paths and invalid actions with pure logic. Cover both orders, leaving early, repeated use, empty inventory, premature skip, interrupted puzzle, reload around completion and the final memory. Verify inactive targets cannot be collected or hinted. A path to the ending does not rule out a stranded alternative order. Add bounded state exploration only if competing consumables or irreversible choices appear.
- Use focused checks while iterating. Follow [project checks](../CLAUDE.md) before pushes with `npm run check` and before merging into `dev` with `npm test`, `npm run build` and `npm run test:e2e`. Add browser coverage as the project rules describe, inspect screenshots outside the repository and run the [separate preview checks](DESIGN-WORKBENCH.md#acceptance-checks). Exercise DE/EN, keyboard controls, mouse, touch, muted play, 16:9, 16:10 and 4:3. Before release test the unchanged linear flow and the new path online, after an update and offline with previously loaded content.

## Decisions for the owner

| When | Open decision | Recommendation pending evidence |
| --- | --- | --- |
| Before implementation | Fork workflow, first test, review availability and effort limits | Use isolated fork branches in place of the upstream direct-main workflow. Agree on the two-room test and book the first review before building tools. No deployment, upstream change, issue creation or paid work follows from this review. |
| After first play | How explicit should directions be? Should the short list become a production rule? | Keep existing glow and named hints. Compare one subtler spoken clue. Keep 10–12 items per published room while testing smaller active subsets. Do not multiply that count by every round. (Superseded: the count applies to every room state, see [requirements](REQUIREMENTS.md#content).) |
| After puzzle and return tests | Is tuning essential? Is returning required or optional? How should skip and replay work? | Prefer the shortest satisfying version. Offer help after insertion. Keep adventure replay separate from visits, preferably in a disposable copy. Decide restart semantics before exposing it. |
| Before broader production | Which beats deserve new art, dialogue, tooling and a separate pack? | Require a second successful chain, one measured art trial and a costed list of changed lines. Revisit the story order before exposing the core early in the full mission. Decide pack identity before promising save compatibility. |
| Before sharing or releasing | Who can access the preview and who approves publishing? | Start local. Agree a protected host only if remote reviewers need one. Verify build isolation, save continuity, offline scope and explicit release approval separately. |
