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
| `tools/scope-guard.mjs` | Executable file-scope guard: checks changed paths against the claimed issue's `## File scope` globs (see below). |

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
- Repository-specific gate commands (`gate:merge`, `guard:migrations`, etc.) became a configurable gates table. Two defaults remain: the generated scaffold's `npm test` (working directory `scaffold/`, emitted only with a scaffold) and the file-scope guard (`node tools/scope-guard.mjs --scope <claimed-issue.md>`, emitted into every package — the de-specialized successor of the source model's `guard:fleet-scope`). Remaining stack-specific gates stay `TBD` until the technical plan selects the stack.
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

## Registering Core Identities

Generated packages ship with an unregistered Core Identities table
(`TBD` logins) and the `VERIFICATION.md` check `Core identities
registered` set to FAIL. Register each identity with the factory CLI
(also available as `npm run identity:register --`):

```bash
node tools/project-factory/register-core-identity.mjs --package generated-projects/<slug> --identity core-1 --login <vcs-login> --machine <os>
```

The command validates its input before writing anything: the package
must contain all three target files, `--identity` must exist in
`delivery-model.json`, the login must be 1-39 letters, digits, or
hyphens with no leading or trailing hyphen, and the machine must be
non-empty. On success it updates the identity's row in the
`DELIVERY-MODEL.md` Core Identities table, the matching
`core_identities` entry in `delivery-model.json`, and — once at least
one identity is registered — flips the `VERIFICATION.md` row to PASS
listing the registered logins. Invalid input fails with a JSON error
and changes nothing; re-running with identical arguments reports
`NO_OP` and leaves all files untouched.

## File-Scope Guard

Every generated package — with or without a scaffold — contains an
executable guard at `tools/scope-guard.mjs` that turns the "File scope
is a hard boundary" rule into a mechanical pre-push check:

```bash
node tools/scope-guard.mjs --scope <claimed-issue.md> [--base <ref>]
```

`--scope` points at a Markdown file (typically the claimed issue body)
whose `## File scope` section lists the allowed paths or globs as
bullets; inline-code backticks around entries are stripped. The guard
collects committed changes (`git diff --name-only <base>...HEAD`,
default base `origin/main`; any git ref works) plus staged and
working-tree changes (`git status --porcelain`) and matches every
changed path against the allowed globs. On success it prints a JSON
`PASS` report and exits 0; on violations it prints a JSON `FAIL` report
listing the violating paths and exits 1; a scope file without a
`## File scope` section is a hard error (exit 1).

The guard is wired into `delivery-model.json` `gates.pre_push` with an
explicit working directory (`.`). The `<claimed-issue.md>` placeholder
is kept verbatim in the machine-readable command: the gate becomes
runnable once the agent substitutes the claimed issue's scope file.

Limits: the self-contained glob matcher supports only `*` (within one
path segment), `?` (one character within a segment), and `**` (across
segments); no brace expansion, character classes, negation, or escape
sequences. A pattern ending in `/` matches everything under that
directory. Paths that git prints C-quoted (spaces, non-ASCII) are only
unquoted, not decoded. The guard checks path scope only — it does not
inspect diff content.

## For External Orchestrators

`delivery-model.json` is stable-schema (`schema_version: 0.1.0`) and can
be consumed alongside `approval-gates.json` and `project.json` to drive
automated agents: branch naming, claim protocol, pre-push gates, and
stop conditions are all machine-readable.

## Source

Template code: `tools/project-factory/delivery-model.mjs` (documents)
and `tools/project-factory/package-tools.mjs` (scope-guard skeleton).
Identity registration CLI:
`tools/project-factory/register-core-identity.mjs`.
Tests: `tests/project-package.test.mjs`, `tests/scope-guard.test.mjs`,
and `tests/register-core-identity.test.mjs`.
