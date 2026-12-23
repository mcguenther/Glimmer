# Mission content and asset tools

Also consult this guide for `assets-src/` and `public/missions/`. Keep instructions and
review artifacts out of `public/` because Astro ships its contents.

- Follow the [pack layout](../docs/STRUCTURE.md#mission-folder) and preserve bilingual IDs.
  Lines live per room in `text/<room>.json`, all others in `text/story.json`, room and item names
  only in `text/names.json`. Each entry holds both languages. To restyle one character list its
  mission lines with `npm run lines -- --speaker pip [--room cabinet] [--lang de]`.
  Released rooms offer 10–12 items per room state. Keep their tests intact when experimenting with subsets.
  Keep music per mission with pauses between tracks.
- Vary viewpoint, palette and light by room. Use each striking motif at most once per mission.
  Reuse shipped assets before considering a new export. Check names against the actual art.
- Read [paint-in guidance](README.md#paint-in-rooms-preferred) and the [asset findings](../docs/LEARNINGS.md)
  before generating. The later paint-in workflow supersedes the older grid advice.
  Export in isolation. The exporter replaces item directories and some hand-edited caches
  are absent from version control. Recheck all interaction boxes after export.
- Codex is a regular image method (owner decision, 2026-12-23): local session, included allowance only, number of pictures
  agreed first. Follow its [rules](../docs/STILLGRUND-ART-DIRECTION.md#painting-with-codex) and [recipe](images/codex.md).
- For technical checks compare dimensions, mask coverage and inclusive patch bounds.
  Prepare `python3 tools/check/room_sheet.py <mission> <room> /tmp/glimmer-sheet.png`
  from the repository root. Ask a human to search the unmarked scene before seeing overlays.
  Check multiple removals together in the real renderer. Do not use vision models for QA.
- Record voices last, after editorial and cost approval. Preserve existing takes and timings.
  Use isolated unvoiced drafts for changed lines. The recording script can spend credits
  immediately after printing its estimate. Do not invoke it to calculate cost.
