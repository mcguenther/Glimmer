# Glimmer design workbench

**Internal review proposal** · Companion to the [adventure roadmap](ADVENTURE-ROADMAP.md), reviewed against `1d6225e`. Since then an isolated adventure preview (`npm run dev:p1`) and a script reader (`npm run dev:reader`) have been built. The preview boundary and feedback rules apply; the other entries and controls below remain proposals.

**Start with a player session and a reproducible observation.** A reviewer should be able to open the relevant build, try the interaction without seeing the solution and describe a problem precisely enough for someone else to reproduce it. The first review can use a launch link, a room sheet and a shared note. Spend on a web tool when a repeated review task takes more time than the tool is likely to save.

## What to deliver alongside each playtest

| Roadmap step | Minimum useful handoff | Add only under this condition |
| --- | --- | --- |
| 0 · Reference | Current game, existing asset sheet, DE/EN line IDs and a note template. | If reviewers cannot reach the example, facilitate the existing screen with a disposable test session. |
| 1 · First playable | One isolated launch into the two-room game with **Start fresh**, **Exit** and a visible revision. Use the same entry for both orders. | If a recurring issue is hard to locate, show the current room, active IDs and last action in an opt-in details view. No state editing. |
| 2 · Puzzle | Add **Resume** and a small list of validated starts including the empty console, insertion and partial tuning. Launch into the real game. | If comparing configurations repeatedly, add a fixed-input puzzle preview. A separate puzzle gallery can wait. |
| 3 · Changed cabinet | Add the post-signal entry and a way to compare earlier and later states with removals intact. | If sheets cannot explain a discrepancy, add a read-only overlay to the real room. Check layout in a full-size player window. |
| 4 onward | Extend only for the next observed review problem. | Repeated transcription errors can justify export. Repeated missed dependencies can justify a generated list. Repeated re-review of unchanged content can justify a change index. |

**Cost test.** Record the slow step and minutes lost in two reviews. Estimate remaining repetitions × minutes saved, including setup, and compare with implementation plus maintenance time. For example, saving five minutes over four remaining reviews justifies less than twenty minutes of work. Prefer a named checkpoint or a better note for an occasional problem. Count tooling inside the [same step budget](ADVENTURE-ROADMAP.md#human-review-and-spending-limits). Isolation and reliable reproduction are part of the game test from day one.

## Reference review available today

1. With dependencies installed, run `npm run dev` locally. In a disposable browser profile open `/play/merely-a-small-misunderstanding/` or `/spielen/eigentlich-nur-ein-kleines-missverstaendnis/` on the local server. These are the current linear game. Observe list use, Pip, inventory selection and what players expect a map card to do.
2. For a targeted visual check, [Playwright helpers](../tests/e2e/helpers.js) already open a room by writing a v1 save in a test browser. `saveAt(0)` targets the cabinet and `saveAt(4)` the core. They mark scenes seen and can omit prior finds or required inventory. Use only in a fresh test context for isolated UI checks. Never copy those saves to a reviewer's browser or count them as evidence of reachability.
3. After the blind search, run `python3 tools/check/room_sheet.py small-misunderstanding cabinet /tmp/glimmer-cabinet.png` with the [asset tool dependencies](../tools/README.md). Repeat for `core` with a different output path. The [sheet](../tools/check/room_sheet.py) reads shipped files. It compares individual item crops before and after removal and shows masks. It cannot show combined patches, browser cropping or touch behavior.
4. Read the console's two interaction lines in [German](../public/missions/small-misunderstanding/text/de.json) and [English](../public/missions/small-misunderstanding/text/en.json). Listen to the matching files under `audio/voice/<lang>/` in the mission. Record whether the ship volunteers the answer too early. Ask a German speaker to read one alternative naturally, then check English intent and character voice. Leave recorded text untouched.

## Preview boundary

Use a **separate local development entry** for the first playable. Keep the fixture and launcher outside `public/` and production page discovery. Prefer the existing Astro dev server with a development-only entry registered by configuration. Verify that a normal build excludes it. If that requires broader changes, use a small separate Vite entry under `tools/` with the same Vue and style setup. Serve committed mission assets read-only from their ordinary URLs. Import the fixture only from the development entry. Avoid copying a full mission or adding a permanent route to the production site. The preview should open at its own origin, such as a dedicated localhost port, with no service worker and no production deployment step.

| Risk in this checkout | Design and verification |
| --- | --- |
| [Content collections](../src/content.config.js), [home](../src/views/HomeView.astro) and [localized play pages](../src/pages/spielen/%5Bmission%5D.astro) include mission folders. Files in `public/` ship as-is. | A draft flag, obscure URL or hidden menu offers no protection. Keep draft definitions, launcher, controls and solutions out of the production import graph. Check built HTML, JS, public assets, sitemap and precache for preview identifiers. |
| [Game.vue](../src/game/Game.vue) builds asset URLs from the mission ID and provides itself as `game`. [createStore](../src/game/store.js) binds browser storage internally. Screens inject the game, including theme, localized strings, layout, audio and store. | Separate the content source from save identity. Reuse the game shell with a narrow way to supply the scoped content, session storage and starting state. Pass them before mounting. Keep ordinary defaults intact. Do not mount a second live game, imitate the whole injected object or patch browser storage globally. |
| [Save and settings](../src/engine/save.js) use `glimmer:save:<id>` and `glimmer:settings`. [Language selection](../src/layouts/BaseLayout.astro) also reads `glimmer:lang`. | Start in memory. For step 2 use tab-scoped session storage with separate preview keys including fixture and revision. Keep settings and language in the sandbox. Never read or write normal keys. Test with sentinel values. Reset clears only the selected sandbox run. Exit stops audio and timers. |
| [Astro PWA](../astro.config.mjs) uses network-first pages and JSON, stale-while-revalidate media and automatic updates. [Pages](../.github/workflows/deploy.yml) runs on main pushes and manual dispatch. The repository includes [CNAME](../public/CNAME). | Use a clean origin without an existing worker. A different path on the same origin still shares storage and may share worker scope. Do not run Pages for previews. If remote review is approved, use a separate access-controlled origin, exclude CNAME and production links, pin the revision and verify no worker controls it. Agree access and expiry first. |
| [Playable pack tests](../tests/content/missions.test.js) require both voice languages, asset references and matching word sequences. [Speech](../src/game/speech.js) can display text without voice. | Reuse unchanged lines with recordings. For a rewritten reading use a preview-only text overlay with `voices: []` in the effective manifest. Keep both language keys and identify the run as unvoiced. Never pair edited text with an old take. No blanket exceptions in release tests. |

Check the preview selection against the real room and text definitions before launch. Fail with the missing ID and source path if a referenced item, line, asset or dependency disappears. Keep the fixture limited to selections, goals, line references and puzzle inputs. Eligibility, consumption, progression and rendering belong to the game. A reviewer can inspect these decisions without maintaining another set of rules.

## Checkpoints

The first human run always uses **Start fresh** with no inspector, solution labels or preselected route. Offer diagnostic entries separately. A short launch identifier selects an allowlisted scenario for this revision. Do not accept arbitrary storage keys, save JSON, URLs or executable actions from a link.

| Proposed entry | Preparation through legal game actions | Expected state on arrival |
| --- | --- | --- |
| `start` | Fresh preview | Both destinations available, no finds, no part, no puzzle result. |
| `empty` | Visit core and inspect console | The missing-part clue is available. Solve and skip are unavailable. |
| `carrying` | Visit cabinet, collect fork, visit core | Fork absent from the cabinet scene and present once in inventory. Console unused. |
| `inserted` | From carrying, select fork and use console | One consumption, console lit, puzzle ready. Revisiting cannot issue another part. |
| `partial` | Open tuning, change one slider to a known unsolved value, leave and return | Same target, changed slider, inserted part. Reload resumes. |
| `echo` | Solve tuning through the game, then visit the cabinet | Persistent response, winding key active, fork still removed. Also exercise assistance in a separate run. |
| `memory` | Collect the winding key | Key removed, memory available, no repeated reward after reload. |

Add entries when their actions exist. If the owner drops tuning, remove its steps and derive the echo from insertion. Build checkpoints by replaying short action sequences through the same validated transitions as player input. Assert expected state before showing the scene. If setup is invalid, report revision, step and failed prerequisite and leave the previous run intact. Do not use the test helper's room index as an adventure checkpoint. A fresh launch may rebuild the scenario once. Reload must resume the current run instead of replaying its starting actions.

**Puzzle details.** [Minigame](../src/game/screens/Minigame.vue) and [TuningGame](../src/game/minigames/tuning/TuningGame.vue) keep transient state in Vue. A remount must restore the actual puzzle state. Use a fixed example for [tuning](../src/engine/minigames/tuning.js).

```json
{
  "start": { "pitch": 0.2, "warmth": 0.3, "volume": 0.4 },
  "target": { "pitch": 0.8, "warmth": 0.7, "volume": 0.6 },
  "tolerance": 0.06
}
```

Set pitch to 0.8 for the partial case. Check the actual values and tolerance after reopening. Resetting sliders leaves the part installed. A later standalone configuration preview must discard outcomes and show that it cannot advance the story.

## Room and asset review

1. **Play first.** Show the normal list over an unmarked room. Record the first ambiguous object, repeated misses and whether the remaining scene feels empty. Test mouse and landscape touch. Try the item and the neighboring hotspot with and without a selected part.
2. **Inspect the same render.** On demand show active, inactive and found IDs, spot boxes, removal patches and a selected mask. Include the current room, cue, language and viewport. Draw against the full image rectangle used by [Room.vue](../src/game/screens/Room.vue), accounting for crop and scale. The full scene is 2752 × 1536, the smaller scene and masks 1376 × 768. Boxes use inclusive source pixels. [Hit tests](../src/engine/hitTest.js) prefer exact item hits to tolerance hits. Room checks collectable items before spots, and falls back to boxes while masks are unavailable. Flag missing masks explicitly.
3. **Compare states.** Find the fork and an incidental object in opposite orders, leave, trigger the change and return. Confirm the same removals, no ghost pixels, no obscured targets, no premature key pickup or hint, and no movement of the scene caused by changing the list. A lit region must remain legible without animation. Check several finds together at both resolutions.
4. **Validate cheaply.** Check actual dimensions, nonempty masks, patch sizes, item and interaction bounds, IDs, uses and line coverage. Report overlaps for human review since some locks intentionally overlap a target. One existing edge case is [dark-corner](../public/missions/small-misunderstanding/rooms/observation-deck/room.json), whose inclusive right edge is 2752 on a 2752-wide scene. The current content bounds test covers items and patches only. Resolve the convention before making that new check blocking. No visual model scoring.
5. **Protect the originals.** [Paint-in and removal](LEARNINGS.md#round-6-paint-in-take-out-replaces-the-item-sheet-approach) supersedes the older grid advice. [paint_room.py](../tools/images/paint_room.py) replaces item directories on export and carries old interaction boxes forward. Hand-edited label caches for the arboretum and deck are absent from a clean checkout. Use shipped assets first. For an approved variant, preserve source inputs and assignments, export in isolation and review geometry before replacing anything. A changed background needs aligned masks and patches or its own matching set.

## Feedback and later tools

Copy this note after each review. The owner decides the next change. Keep raw comments apart from the decision. Record an explicit approval only for the reviewed scope.

```text
Revision / fixture / language / device / viewport:
Clean start or diagnostic checkpoint / prior exposure:
Room / item, spot, puzzle or line ID / source path:
What the player tried and expected:
What happened / exact words / help used:
Reproduction steps / impact / evidence:
Owner decision (keep, revise, simplify, drop, pending):
One next question / responsible person / retest result:
```

For example, a report that the player returned to the core after hearing `core.song-console-without` should distinguish following a named direction from inferring a destination. Record the line, the chosen room and the player's explanation. Test a shorter cue in a later run before changing global hint behavior. This example is hypothetical.

| Observed need | Smallest useful addition | Avoid |
| --- | --- | --- |
| Editors repeatedly hunt for lines | Derive a bilingual list with speaker, trigger, file, playback and timing status. Show unlinked recordings separately. Check voice configuration and lock as well as words. | A parallel catalogue or a claim that matching words prove performance quality. |
| Reviewers lose or retype notes | Local drafts by revision, mission, entity, language and checkpoint. Copy or download versioned JSON with status, comments, reproduction and readable names. Provide a text fallback. | Uploads, accounts, browser data, normal saves, automatic issue creation or changes from comments. |
| Reviewers repeatedly inspect unchanged assets | Start with a Git file list between two named revisions. Later generate build-time hashes for affected entities and dependencies. Keep a human-selected baseline, preserve orphan notes and flag stale approvals, including shared renderer changes. | Hashing media in the browser, silently moving the baseline or treating approval as a release command. |
| Authors cannot explain a dependency | Generate a text table from validated definitions. Separate room visits, required items and effects, and narrative triggers. Link each to an available checkpoint. | Hand-maintained graphs, interpreting navigation cycles as deadlocks or claiming a path proves all orders safe. |

## Acceptance checks

- A reviewer reaches the requested artifact without unrelated gameplay, reproduces the same state and returns one actionable note. Removing the workbench leaves normal gameplay intact.
- Test the preview server separately in a fresh browser context. [Playwright's default configuration](../playwright.config.js) serves the built production site on port 4400. Its green result alone cannot exercise a separate development entry. Check both visit orders, invalid checkpoints, interrupted use, repeated clicks, blocked storage, reload, reset and exit. Compare sentinel saves, settings and language before and after. Keep screenshots outside the repository.
- On the production build verify that preview paths, fixture IDs, code, assets unique to the preview and checkpoint controls are absent. Check the ordinary map, progress islands and both localized game URLs. Test offline warm loads separately with the production worker. After an update, verify that fresh room JSON still lines up with cached media. If geometry changes, version the media URLs together before release.
- The owner decides when to invest in remote access, an inspector or stored reviews. Until then, keep reviews local and use the smallest handoff in the table above.
