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
| `tools/claim-check.mjs` | Executable claim-protocol checker: resolves a contested atomic claim from saved `gh issue view` JSON, offline (see below). |

## Key Properties Preserved From The Source Model

- Identity is chosen by the human, never inferred; only identities registered in the package's Core Identities table are valid.
- Atomic claim protocol: self-assign, CLAIM comment with ISO-8601 timestamp, ~20 s re-read; the earliest valid CLAIM (registered identity, not retracted) wins — by creation time, with the tracker's comment order as tie-break — losers retract with `CLAIM-RETRACT`, and unregistered CLAIMs never block a claim; the assignee is the authoritative ownership signal.
- The issue's `## File scope` is a hard boundary; agents stop instead of expanding it.
- Fresh branches from `origin/main` as `core/<login>/<issue>-<slug>`; no direct pushes to `main`; `--force-with-lease` only.
- Independent review is mandatory; self-approval is forbidden; squash merge only after gates pass on the current merge result.
- Schema/migration work is serial and lock-protected; locks older than 48 hours escalate to a human.
- Stop conditions cover legal/compliance/product decisions, deployment authorization, scope expansion, lock overrides, and delivery-model conflicts.

## What Was De-Specialized

- Hardcoded GitHub logins were replaced by an unregistered Core Identities table (`TBD`) that humans fill in before the first core session.
- Repository-specific gate commands (`gate:merge`, `guard:migrations`, etc.) became a configurable gates table. Two defaults remain: the generated scaffold's `npm test` (working directory `scaffold/`, emitted only with a scaffold) and the file-scope guard (`node tools/scope-guard.mjs --scope <claimed-issue.md>`, emitted into every package — the de-specialized successor of the source model's `guard:fleet-scope`). Remaining stack-specific gates stay `TBD` until the technical plan selects the stack.
- Migration lock and migration guard tooling is marked `TBD` until the target project adopts a database and configures it. Since issue #5 the section is brief-driven: a brief that declares or implies a database (`Database:` / `Baza danych:` field, or database keywords) keeps the lock-protected serial rules, while a brief without one gets an explicit "Not applicable until a database is adopted" placeholder — mirrored in `delivery-model.json` under `database` (`{ adopted, hint }`). A declared `Stack:` / `Technologie:` field is echoed informationally in the gates table's `TBD per adopted stack (<stack>)` row.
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
collects committed changes (`git diff --name-only --no-renames
<base>...HEAD`, default base `origin/main`; any git ref works — renames
stay visible as delete + add so both sides are checked) plus staged and
working-tree changes (`git status --porcelain --untracked-files=all`)
and matches every changed path against the allowed globs. On success it
prints a JSON `PASS` report and exits 0; on violations it prints a JSON
`FAIL` report listing the violating paths and exits 1; operational
problems (a scope file without a `## File scope` section, a failing git
command) report status `ERROR` and exit 1. Keep the scope file itself
outside the repository working tree — otherwise the guard reports its
own input as an out-of-scope change.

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

## Claim-Protocol Checker

Every generated package also contains an executable checker at
`tools/claim-check.mjs` that applies the atomic claim protocol
mechanically instead of leaving the winner rule to agent judgment:

```bash
gh issue view <n> --json comments,assignees > /tmp/issue.json
node tools/claim-check.mjs --issue /tmp/issue.json --model delivery-model.json --login <CORE_LOGIN>
```

Save the issue JSON outside the repository working tree (a temp
directory, as above) so the file-scope guard does not flag it as an
out-of-scope change.

When `--issue` is omitted the issue JSON is read from stdin (so the
`gh` output can be piped straight in); `--model` defaults to
`delivery-model.json` in the working directory. The checker is strictly
offline: it never calls `gh` or the network itself — the agent fetches
the issue JSON, the checker only evaluates it.

It reads the registered identities (`core_identities` entries with
status `registered`) from `delivery-model.json` and fails with a clear
error telling the user to run the identity registration first when none
is registered. Comments are ordered by `createdAt` (ISO-8601,
lexicographic) with the array position gh returned as the tie-break; a
CLAIM is a comment whose body starts with `CLAIM <login> <timestamp>`,
attributed to its comment author (compared case-insensitively to the
registered `vcs_login` values, so nobody can claim or retract as
someone else); a later `CLAIM-RETRACT` comment by the same author
retracts it. The valid CLAIM with the lowest order wins; CLAIMs from
unregistered identities and retracted CLAIMs are reported under
`ignored_claims` with a reason and never block or win — so no deadlock
outcome is possible. The verdict is one JSON object
(`{ status, login, winner, valid_claims, ignored_claims }`): `WIN`
exits 0; `LOSE` (with the required back-off action: remove your
assignment and post `CLAIM-RETRACT <login>`) and `NO_VALID_CLAIM` exit 1.

The checker is referenced in the generated `DELIVERY-MODEL.md` claim
section and in `delivery-model.json` `claim_protocol.checker`. It is a
claim-time tool, not a pre-push gate, so it does not appear in
`gates.pre_push`.

## For External Orchestrators

`delivery-model.json` is stable-schema (`schema_version: 0.1.0`) and can
be consumed alongside `approval-gates.json` and `project.json` to drive
automated agents: branch naming, claim protocol, pre-push gates, and
stop conditions are all machine-readable.

## Source

Template code: `tools/project-factory/delivery-model.mjs` (documents)
and `tools/project-factory/package-tools.mjs` (scope-guard and
claim-check skeletons).
Identity registration CLI:
`tools/project-factory/register-core-identity.mjs`.
Tests: `tests/project-package.test.mjs`, `tests/scope-guard.test.mjs`,
`tests/claim-check.test.mjs`, and
`tests/register-core-identity.test.mjs`.
