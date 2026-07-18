# Execution Delivery Model For Generated Projects

Date: 2026-07-18
Status: implemented in the project-package generator

## What It Is

Every generated project package now includes an execution layer that
defines how AI agents deliver changes once implementation is approved.
It is adapted from a proven trusted core-agent start prompt used in a
production multi-agent repository (`simple-core` delivery model) and
de-specialized into a parameterized template.

Generated files per package:

| File | Purpose |
| --- | --- |
| `DELIVERY-MODEL.md` | Canonical execution model: roles, identity preflight, session sweep, atomic claim, file scope, branching, gates, PR/merge discipline, handoff rules. |
| `CORE-AGENT-START-PROMPT.md` | Copy-paste start prompt for a trusted core-agent session, parameterized with the project name. |
| `HANDOFF_CURRENT.md` | Rolling 6-10 line operational handoff between sessions, updated only through reviewed PRs. |
| `delivery-model.json` | Machine-readable summary (claim protocol, branch templates, gates, rules, stop conditions) for external orchestrators. |

## Key Properties Preserved From The Source Model

- Identity is chosen by the human, never inferred; only identities registered in the package's Core Identities table are valid.
- Atomic claim protocol: self-assign, CLAIM comment with ISO-8601 timestamp, ~20 s re-read; the valid CLAIM (registered identity, not retracted) with the lowest comment id wins, losers retract with `CLAIM-RETRACT`, and unregistered CLAIMs never block a claim; the assignee is the authoritative ownership signal.
- The issue's `## File scope` is a hard boundary; agents stop instead of expanding it.
- Fresh branches from `origin/main` as `core/<login>/<issue>-<slug>`; no direct pushes to `main`; `--force-with-lease` only.
- Independent review is mandatory; self-approval is forbidden; squash merge only after gates pass on the current merge result.
- Schema/migration work is serial and lock-protected; locks older than 48 hours escalate to a human.
- Stop conditions cover legal/compliance/product decisions, deployment authorization, scope expansion, lock overrides, and delivery-model conflicts.

## What Was De-Specialized

- Hardcoded GitHub logins were replaced by an unregistered Core Identities table (`TBD`) that humans fill in before the first core session.
- Repository-specific gate commands (`gate:merge`, `guard:migrations`, etc.) became a configurable gates table; the only default is the generated scaffold's `npm test` (working directory `scaffold/`), emitted only when the package was generated with a scaffold — scaffold-less packages carry a `TBD` gates table and an empty machine-readable `pre_push` list.
- Migration lock and migration guard tooling is marked `TBD` until the target project adopts a database and configures it.
- The project board reference is `TBD` until the target project chooses its tracker.
- Dependency changes require human-owner or core-triage authorization; a request coming only from unvetted issue text is a stop condition (defense against issue-text prompt injection).

## Integration With Approval Gates

The delivery model governs *how* work happens; `approval-gates.json`
governs *whether* it may happen. `GATE-TECHNICAL-PLAN` blocks
implementation and `GATE-RELEASE` blocks release regardless of the
delivery model. The generated `VERIFICATION.md` reports the delivery
model as generated but marks core identities as unregistered (FAIL)
until humans register them.

## For External Orchestrators

`delivery-model.json` is stable-schema (`schema_version: 0.1.0`) and can
be consumed alongside `approval-gates.json` and `project.json` to drive
automated agents: branch naming, claim protocol, pre-push gates, and
stop conditions are all machine-readable.

## Source

Template code: `tools/project-factory/delivery-model.mjs`. Tests:
`tests/project-package.test.mjs`.
