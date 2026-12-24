# Glimmer – notes for agents

Upstream is `wi-wissen/Glimmer`. The adventure (Act I) was developed in the fork `mcguenther/Glimmer`; issue links in
the docs point there.

## Start here

- Work directly on `main`: no feature branches, no pull requests, unless the owner or the session asks for a branch.
  Push after each finished, tested step. **A push to `main` publishes the site.**
- Chat with the owner in German. Everything in the repository is English: code, comments, docs, commit messages.
  Player-facing text needs English and German.
- Owner requirements: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md). They are binding; never swap one for your own idea
  without asking. Folder structure and naming: [docs/STRUCTURE.md](docs/STRUCTURE.md).
- Check `git status -sb` and the base revision first. Preserve other work.
- **Current focus: Act I only.** It is a complete story: nothing a player sees may hint at Acts II and III
  ([parked transition](docs/STILLGRUND-ACT-II-TRANSITION.md)). Exceptions only at the owner's request.

## Read only the guidance your task needs

Before working in a subtree, read its `AGENTS.md` if it is not already in context.
A session started at the root may only have this file. For cross-cutting tasks combine the
relevant guides. More specific guidance applies within its directory.

| Task | Guide |
| --- | --- |
| Coordination, delegation, handoff | [Coordinator](docs/ORCHESTRATION.md) |
| Plot, characters, room-by-room state | [Story overview](docs/STORY-OVERVIEW.md) |
| Game screens, UI, story and navigation | [Game](src/game/AGENTS.md) |
| Engine, content contracts, saves and progress islands | [Engine](src/engine/AGENTS.md) |
| Mission content, artwork, audio and asset tools | [Content](tools/AGENTS.md) |
| Workbench, isolated previews, test automation and QA | [Workbench and tests](tests/AGENTS.md) |

## Shared constraints

- Keep Astro static, Vue 3 Options API, Tailwind CSS 4 and the offline PWA. Support desktop
  and landscape tablets. Mission packs supply content. Keep mission IDs out of engine logic.
- Keep experiments out of production builds and normal storage. Never call AI services
  at runtime or use vision models for QA. Get approval before paid generation.
- Theming: mission manifests give colours as hex, fonts by display name (loaded from fonts.bunny.net), radii as Tailwind
  steps (`none` … `full`). The engine turns them into CSS variables that Tailwind utilities read. No Pinia.
- Language: English default, German if any browser language is German; manual choice is stored.
- Targets: desktop and tablets (landscape). Phones are out of scope for now.
- Hidden-object rooms have 10–12 items per room state. Scenes must vary: each room its own viewpoint, palette and light;
  a motif like a round window at most once per mission.
- Music is per mission (a few tracks), not per room, with pauses between tracks.
- Voice recording happens last, once texts are final.
- Use `npm ci` for a fresh checkout and `npm run dev` for local work. Before every push run `npm test`, `npm run build`
  and `npm run test:e2e` (Playwright, real window sizes). `npm run check` runs only the browser tests your changes since
  `origin/main` can break; it is enough while iterating and for changes to documentation alone.
- Run the browser tests in the background. Leave `src`, `public`, `tools` and `tests` alone until the run has ended,
  because it reads them live. Push only once it passed.
- Add a browser test only for an owner requirement, or where a fault would block a player or lose
  a save. Otherwise a screenshot is enough. Inspect screenshots of visible changes and keep
  scratch output outside the checkout.
- Hand off the exact revision, changes, checks, remaining risks and next decision.
  Distinguish technical checks from actual human feedback.
