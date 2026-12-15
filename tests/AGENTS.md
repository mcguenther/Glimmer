# Workbench and verification

## Choose the check

- Run commands at the repository root. Use focused tests while iterating, for example
  `npm test -- tests/engine/progress.test.js` or `npm test -- tests/content/missions.test.js`.
- Build before browser checks. Run `npm run test:e2e -- tests/e2e/room-play.spec.js`
  for a focused room check. The default [Playwright config](../playwright.config.js)
  reuses port 4400. Confirm it serves the candidate. Follow the root checks before pushing.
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
