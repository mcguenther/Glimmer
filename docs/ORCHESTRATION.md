# Coordinating Glimmer work

> Written for the fork `mcguenther/Glimmer`, its tickets and its `dev` branch. In this repository the workflow in
> [AGENTS.md](../AGENTS.md) wins: work happens on `main`.

Read this guide when leading a phase or handing one over. Keep live assignments and
decisions in the parent GitHub issue. The milestones [Act I playable](https://github.com/mcguenther/Glimmer/milestone/1)
and [Act I released](https://github.com/mcguenther/Glimmer/milestone/2) set the order of work; their descriptions and tickets are the plan.

## Resume with minimal context

1. Read the owner's latest scope, the parent and the relevant child issues. Check dependencies,
   open work and candidate commits in the fork before assigning anything twice.
2. Confirm that the checkout contains the [root instructions](../AGENTS.md). An issue may cite
   an older design snapshot. Start new issue branches from the current `dev` revision and
   target pull requests at `dev`. Resume existing feature branches only after checking their
   history and relationship to `dev`. Do not use `main` or the legacy P1 branch as the base
   for new work.
3. Take the next step from the open tickets of the current milestone. The [roadmap](ADVENTURE-ROADMAP.md) is historical.
   A phase identifies the next playable result. A pillar identifies which work it involves.
   For GitHub triage use one phase label such as `phase:p1` and any applicable
   `pillar:game`, `pillar:engine` and `pillar:workbench` labels. Reserve `agent-ready` for
   unblocked work and `human-review` for decisions requiring a person.

| Pillar | Ownership |
| --- | --- |
| Game | Player experience, puzzles, story, search quality and presentation |
| Engine | Reusable state transitions, data contracts, compatibility and persistence |
| Workbench | Isolated test entry, diagnostics, repeatable checks and human review |

## Delegate within the owner's scope

- Delegate when requested. Use one writer for shared game, store, schema and engine files.
  Run at most two subagents concurrently, one implementation and one supporting task.
  No recursive delegation. Share the phase budget across all tasks and review it halfway.
- Match the model to the task: the strongest available one for integration and hard decisions,
  cheaper ones for bounded reviews, test runs and drafts, with reasoning effort to match. Check which
  models are available. Do not go below the level agreed with the owner without asking. In Codex,
  set `fork_turns="none"` for explicit model overrides.
- Give each worker a compact brief with issue, exact starting SHA, allowed files or read-only
  scope, relevant guides, acceptance checks, budget and stop condition. Include the root
  rules when context is not inherited. Keep large logs and unrelated chat history out.
- Code contributors use separate branches when working independently. In a shared checkout
  only the integration owner changes branches or stages shared work. Review each diff before
  integration. Return failures to the original writer with reproduction steps.

## Record the handoff

The coordinator alone updates the parent description. Preserve owner notes and link the
child results. With permission to post, workers append findings to their own issue only.
Otherwise return them to the coordinator. Keep personal information out of public issues.

Record the branch, verified SHA, launch and reset steps, status by pillar, checks, blockers,
actual usage if available and the next decision. Once the candidate passes independent QA,
give the owner a clean start without solution hints. Keep the human playtest open until a
person has played. Wait for the owner's decision before starting the next phase.
