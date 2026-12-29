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
- **Current focus: Act I only.** Start only tickets from the milestone
  [Act I playable](https://github.com/mcguenther/Glimmer/milestone/1), then from
  [Act I released](https://github.com/mcguenther/Glimmer/milestone/2). Leave tickets labelled `later` alone. Act I is a
  complete story: nothing a player sees may hint at Acts II and III
  ([parked transition](docs/STILLGRUND-ACT-II-TRANSITION.md)). Exceptions only at the owner's request.
- One such exception is the point-and-click game, **pnc** for short. When the owner says "pnc", work from
  `origin/dev-pointnclick` instead of `dev` and read `pointnclick/AGENTS.md` there first; this branch does not have
  that folder. `dev-pointnclick` takes over `dev` now and then, but is not merged into it until the owner decides so.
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
  `npm run check`: unit tests, build and the browser tests your changes since `origin/dev` can
  break. Before merging into `dev` run everything: `npm test`, `npm run build`, `npm run test:e2e`.
  A change to documentation alone needs only `npm run check`, which then skips the browser tests.
- Run these checks in the background and never sit waiting for them. Meanwhile inspect screenshots,
  write the pull request text and the briefing, or read ahead. Leave `src`, `public`, `tools` and
  `tests` alone until the run has ended, because it reads them live. Push or merge only once it passed.
- Add a browser test only for an owner requirement, or where a fault would block a player or lose
  a save. Otherwise a screenshot is enough. Inspect screenshots of visible changes and keep
  scratch output outside the checkout.
- Hand off the exact revision, changes, checks, remaining risks and next decision.
  Distinguish technical checks from actual human feedback.

## Owner briefing

End every substantial piece of work, and every status answer, with a briefing for the owner in
German. Use natural, complete sentences rather than clipped notes. Say in words what each ticket
is about; a number alone is not enough. Explain technical terms. Use these sections and leave
out any that would be empty, except the last:

1. **Was passiert ist:** the results and what they mean for the game, including failed checks.
2. **Was gerade läuft:** work in progress, and who or what is doing it.
3. **Was du jetzt tun kannst:** tickets that could start now if there is budget to spare. For
   each, give the benefit, what it needs (such as a local session) and a suitable model.
4. **Was danach kommt:** the next steps in order, and what each one waits for.
5. **Offene Entscheidungen:** each question with its consequences and a recommendation. If there
   are none, say so.

For every visible change, show before and after screenshots or pictures of what is new. Keep them
outside Git. Workers who report to a coordinator supply the facts and pictures; the coordinator
writes the briefing.
