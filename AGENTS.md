# Glimmer fork

Work in `mcguenther/Glimmer`. Speak German with the owner. Write code, documentation,
commits and GitHub updates in English. Player-facing text needs English and German.

## Start here

- Check the requested task, `git status -sb`, remotes and base revision. Preserve other work.
- `dev` is the permanent integration branch. Start new issue branches from the current
  `dev` revision and target pull requests at `dev`. Review and verify each change before
  integration. Resume existing branches only after checking their relationship to `dev`.
- `feature/p1-two-room` is a historical development branch, not the base for new work.
  Integrate relevant existing work through reviewed pull requests; preserve branch history.
- Never push or merge to `main`, change upstream or dispatch Pages. A push to `main`
  can publish the site. Release decisions remain with the owner.
- For feature work, respect [owner requirements](docs/REQUIREMENTS.md) and follow
  [project structure](docs/STRUCTURE.md). Ask before changing an owner requirement.
- GitHub holds live status. Only the coordinator edits the parent issue and shared
  instructions. Do not maintain a shared status file. An issue alone does not authorize work.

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
- Use `npm ci` for a fresh checkout and `npm run dev` for local work. Before every push run
  `npm test`, `npm run build`, then `npm run test:e2e`. Cover visible changes in
  `tests/e2e/` and inspect screenshots. Keep scratch output outside the checkout.
- Hand off the exact revision, changes, checks, remaining risks and next decision.
  Distinguish technical checks from actual human feedback.
- Report to the owner in plain, complete German sentences: what was done, what is still open
  and what the owner needs to decide. Explain ticket numbers and technical terms.
- For every visible change show the owner before and after screenshots, or pictures of what
  is new. Keep them outside Git.
