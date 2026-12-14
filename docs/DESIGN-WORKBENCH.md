# Glimmer: Game Design Workbench

**Status:** reviewable product/technical proposal; companion to [ADVENTURE-ROADMAP.md](ADVENTURE-ROADMAP.md).

## Goal and scope

A lightweight internal web interface for human game design, editorial review and targeted playtesting, not a second game engine, full CMS or issue tracker. It should reveal the actual current content and behavior of a mission, so reviewers do not have to play through the entire mission or read source code after every agent change.

Prefer a local/dev or isolated preview route (e.g. `/design/`), built from existing mission JSON, asset references and game components. The route and deployment details are proposals. No new backend, accounts, database, external AI service, or live GitHub write integration is required. Do not expose spoiler tools or test checkpoints in production builds. A hidden route alone is not protection; if access control is required use an appropriate preview host. Existing public mission assets may already be inspectable, so this is not a promise of secret puzzle solutions. Isolate preview saves, caches and deployments.

## Functional scope and incremental order

| Module | First useful version | Later, when needed |
|---|---|---|
| Mission overview | List rooms, assets, search rounds, puzzles and current build revision | Status summaries and broken references |
| Room inspector | Unmarked original scene, selectable object overlays, clickable object details | Select round/state, show found patches, before/after, event preview, animated layers |
| Asset catalogue | Searchable thumbnails, IDs, paths, room and item references | Uses/requirements, audio and variant preview, filters for new/changed assets |
| Puzzle lab | Launch existing real puzzle component with a defined config | Inventory slot fixtures, partial/solved states, seed/config comparisons and resume |
| Test checkpoints | Open real game at a handful of valid prepared states in sandbox | More checkpoints derived from tasks and graph nodes, optional advanced state editing only if needed |
| Flow views | Generated simple navigation/dependency listing | Clickable graph, separate narrative view, links to test states |
| Story viewer | Read dialogue sequences, select language, play existing audio | Bilingual comparison, filter by character/trigger, stale/missing audio indications |
| Review and change tracking | Local comments and export with revision | Import, stable entity fingerprints, preserve approvals on unchanged content, mark affected content for re-review |
| Validation | Surface reference and test results | Simple deterministic reachability/consumption diagnostics with actionable links |

Start with a useful inspector and puzzle launch based on today's mission and components. Add features with the corresponding gameplay mechanics. No elaborate workbench framework is required before the first playable experiment.

## Inspection details

Room inspector: show scene as a player sees it before revealing solutions. Toggle target labels, active search round, all targets, bounding boxes/masks, inventory hotspots, found-state removal patches and changed room state. Inspect position and sprite/icon, related task, where obtained and where used. Ensure the actual renderer is used when testing layering/cropping; a schematic overlay can supplement it. Compare base vs changed state, inspect overlap and any ghost pixels. Found targets always disappear. Non-target decorative objects remain.

Catalogue: enumerate mission content automatically using stable entity IDs (qualified by mission, kind and owner where needed). Display human names, asset path, thumbnail/audio player and related entities. Cover rooms and variants, targets, inventory objects, puzzle instances, events, cutscenes, characters, dialogue, animation and sound where represented. Do not require manual parallel catalogue metadata if it can be derived.

Puzzle lab: run the production component with the real mission config and safe fixtures. Provide empty inventory, required parts present, already inserted, partial solution (where supported), solved and reset modes. A fixed seed makes experiments reproducible. Allow leaving and resuming in game. Distinguish preview-only manipulation from legal in-game progression. Show prerequisites and effects without necessarily firing effects when merely previewing a puzzle.

Checkpoints: e.g. mission start, first room choice, incomplete circuit, part obtained, part inserted/partial puzzle, event fired, changed room/second round and finale. Launch into the real game with a valid prepared state, never overwriting the user's normal localStorage save. Give a clear sandbox indicator and a reset/exit action. Prefer fixtures produced by replaying valid actions through real logic or explicitly validated saved states, not ad hoc contradictory flag combinations.

## Generated flow views

Keep three concepts separate:

1. Navigation: which rooms can be visited together, where transitions lead and what unlocks them; revisits are not narrative branches.
2. Task/dependency flow: sources and uses of inventory, prerequisites, puzzle completion, effects, search phases and room variants; distinguish alternative orderings, required conjunctions and genuine optional branches. Show cycles in navigation without treating them as logical deadlocks.
3. Narrative flow: cutscenes, story beats, triggers, optional dialogue and finale. The main narrative is largely linear; do not invent branches.

Build diagrams from mission definitions, not manually drawn screenshots. Start with a simple readable table or generated Mermaid graph; more interactive rendering (e.g. Vue Flow) is optional. Nodes should eventually link to inspector details, relevant assets/dialogues and applicable checkpoints. Provide an accessible text representation when graphs are dense. A diagram is not itself a proof of reachability.

## Local editorial review and agent handoff

Reviewers can attach a comment and status (unreviewed / approved / needs revision) to a stable content entity, or to the whole mission/build. Useful examples are a specific item in a search round, a room variant, a dialogue line or sequence, and a puzzle instance. Store locally in the browser, scoped to the mission and review context. Capture the build/commit identifier, entity ID, and content fingerprint if available. A reviewer label can be optional; no account system is needed.

A single **Copy feedback** button exports all relevant review records for the selected mission/review stand in a machine-readable JSON document; support file download as a convenience, and import later if needed for collaboration or comparing browser sessions. JSON alone is sufficient; YAML need not be supported initially. Include both approvals and revision requests, stable IDs, human-readable names, paths, comments and revision references. Optional links to test checkpoints help agents reproduce feedback. Do not include private browser data or unrelated normal saves. Handle clipboard failures with a visible fallback. Preserve draft comments through reload and avoid silently discarding conflicts during later imports.

Illustrative export (not a final schema):

```json
{
  "schemaVersion": 1,
  "mission": "small-misunderstanding",
  "reviewedRevision": "example-commit-sha",
  "reviews": [
    {
      "entity": {"kind": "room", "id": "arboretum"},
      "status": "needs-revision",
      "comment": "Add more small, visually consistent distractors.",
      "contentFingerprint": "example-hash"
    },
    {
      "entity": {"kind": "dialogue", "id": "intro.ship-welcome", "language": "de"},
      "status": "needs-revision",
      "comment": "More natural spoken German; reduce abrupt fragments."
    },
    {
      "entity": {"kind": "puzzle", "id": "fabricator"},
      "status": "approved",
      "checkpoint": "fabricator-part-inserted"
    }
  ]
}
```

The export is input to a coding/content agent, not an instruction to apply changes automatically. Review statuses should remain local and should not block deployment unless an explicit future policy says so.

## Changes since last reviewed build

Use deterministic metadata, not AI summaries. A lightweight build-time index can record stable IDs, relevant source paths, content/asset hashes and commit SHA (or an explicit dirty/local build identifier). On first review, save a baseline locally or export it. Compare the current index with that baseline: new, modified, deleted, unchanged. Show changed text/config/assets and retain comments and approvals for unchanged entities; flag outdated approvals when their relevant content changes. Reviewers should explicitly accept a new baseline, not have it replaced on every page load. Distinguish last loaded from last reviewed if both are shown. Removed entities retain an identifiable orphaned review record until resolved.

Start simple (entity-level hashes and a changed list). Avoid a full Git UI, pixel diffs or expensive rendered visual comparisons. Consider relevant dependency fingerprints so a puzzle whose required item or shared renderer changed is not falsely marked as fully unchanged. Global engine changes should trigger an appropriate playtest warning, not necessarily invalidate every individual artwork approval. Do not hash large images on every browser load; a small generated manifest or existing build artifact is preferable. Record limitations of change detection. Audio freshness can reuse existing text/voice lock or timing validation when available.

## Validation and acceptance

Reuse Zod, existing content/engine tests and deterministic checks for reference integrity, missing files, duplicate IDs, dialogue coverage, stale audio, scene/mask/patch geometry, reachability, consumable use and obvious dependency cycles. For the early slice, specifically test both allowed visit orders, leaving and resuming a puzzle, reload persistence, repeat event triggers, found-object removal in changed variants and reaching the story payoff. Avoid claiming all possible states are verified by a simple graph traversal. Report test failures and diagnostic paths; no vision-model scoring.

A workbench feature is useful if a human can review the actual changed artifact without navigating unrelated gameplay, can reproduce it, and can communicate precise feedback to an agent. The first release should show at least one real room with optional overlays and a real puzzle launch; the integrated slice should add valid sandbox checkpoints and room-state inspection. Feedback export and change tracking should be implemented as small increments when human review becomes repetitive. Maintain desktop/tablet usability where relevant; do not add a mobile requirement without agreement. Keep tools separate from published player-facing builds and preserve existing game behavior.

## Review questions

Which functions can be implemented immediately using the existing repo without core changes? Can the workbench reuse components without coupling to UI internals or adding a second engine? What is the smallest safe checkpoint interface? What is the lowest-maintenance build index and review storage? Which features should wait until the first playtest? How can the fork preview be made easily accessible to reviewers without publishing spoilers or overwriting production state?
