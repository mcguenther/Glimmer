# Workbench and verification

## Choose the check

- Run commands at the repository root. Use focused tests while iterating, for example
  `npm test -- tests/engine/progress.test.js` or `npm test -- tests/content/missions.test.js`.
- `npm run check` compares the branch and the worktree with `origin/main` and runs the browser
  tests of the affected groups (`npm run check -- --list` only names them). The published game is
  checked with every change that can reach the browser; the adventure preview and the script reader
  only when they can be affected. Documentation and unit tests alone start no browser test.
- The slow preview specs in `FULL_ONLY` ([groups.js](groups.js): walkthrough, figures, dialogue
  look and voice, handover, deck light) run only with `npm run test:e2e`, or when the spec itself
  changes. When you work on one of these features, run its spec yourself before pushing.
- A spec's group follows from the server it uses: port 4401 is the preview, 4402 the script reader,
  otherwise it tests the published game. Keep one group per file. The Pages release runs only the
  published game (`test:game`, `test:e2e:game`); list new unit tests of the preview or the tools
  in [groups.js](groups.js).
- Preview specs import `test` from [previewTest.js](e2e/previewTest.js), which changes places without
  the short transition; a context that a spec opens itself needs `instantPlaces`. Only `p1-travel.spec.js`
  runs the transitions.
- `published-adventure.spec.js` plays Act I on the built site.
- Do not repeat a check per language or window size in a test of its own: resize within one test, and use
  German, whose texts are longer, unless the language itself matters.
- Build before browser checks. Run `npm run test:e2e -- tests/e2e/p1-orders.spec.js`
  for a focused room check. The default [Playwright config](../playwright.config.js)
  reuses port 4400. Confirm it serves the candidate. Follow the root checks before pushing and merging.
- Verify DE and EN, mouse and landscape touch, muted play, 16:9, 16:10 and 4:3 where
  relevant. Record actual devices separately from emulation. Keep screenshots outside Git.

## Isolate prototypes

- Use the [preview boundary](../docs/DESIGN-WORKBENCH.md#preview-boundary).
  Reuse real components, assets and validated game actions. A draft manifest can still
  reach production routes. Keep preview fixtures and tools outside public assets and
  production imports. Verify the built output, sitemap and service worker separately.
- Use a separate origin without a controlling service worker and disposable state.
  Test sentinel values for normal saves, settings and language before and after the run.
  Exercise reset, exit and reload according to the approved persistence scope.
- Test the dev preview independently of the built site. Check both room orders, early
  departure, repeated use, lost items and inactive targets. Report the exact SHA and route.
- Start human review without diagnostic overlays or prepared inventory. A staged save from
  `tests/e2e/helpers.js` tests individual screens but cannot prove a legal path or enjoyment.
  Use the [feedback template](../docs/DESIGN-WORKBENCH.md#feedback-and-later-tools).
