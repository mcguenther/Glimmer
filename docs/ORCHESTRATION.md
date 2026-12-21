# Coordinating Glimmer work

Read this guide when leading a phase or handing one over. Keep live assignments and
decisions in the parent GitHub issue. [P1 starts at #1](https://github.com/mcguenther/Glimmer/issues/1).

## Resume with minimal context

1. Read the owner's latest scope, the parent and the relevant child issues. Check dependencies,
   open work and candidate commits in the fork before assigning anything twice.
2. Confirm that the checkout contains the [root instructions](../AGENTS.md). An issue may cite
   an older design snapshot. Start new issue branches from the current `dev` revision and
   target pull requests at `dev`. Resume existing feature branches only after checking their
   history and relationship to `dev`. Do not use `main` or the legacy P1 branch as the base
   for new work.
3. Use the relevant step of the [roadmap](ADVENTURE-ROADMAP.md#playable-increments).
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
  For P1 run at most two subagents concurrently, one implementation and one supporting task.
  No recursive delegation. Share the phase budget across all tasks and review it halfway.
- When the owner selects Astra, Sol and Terra, keep integration and hard decisions with Astra.
  Prefer `gpt-6.2-sol` for implementation and code review, `gpt-6.1-terra` for bounded reviews,
  test execution and editorial drafts. Check available models. Use low or medium reasoning
  according to the task. In Codex, set `fork_turns="none"` for explicit model overrides.
  Do not default to inheriting Astra for routine tasks or substitute Luna without agreement.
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
