# Upstream Feedback: Simple-Core Delivery Model

Date: 2026-07-18
Status: findings confirmed by adversarial review; mitigations adopted downstream

## Purpose

This report is addressed to the maintainers of the `simple-core`
trusted core-agent start prompt. While adapting that prompt into a
parameterized delivery-model template for generated project packages,
we confirmed two safety defects in the source model's literal text:
one liveness/availability defect in the atomic claim protocol and one
prompt-injection channel in the dependency-authorization rule. Each
finding below quotes the source rule, describes concrete failure
scenarios, and states the mitigation we adopted in our derived
template. The report is self-contained and can be shared as-is.

## Finding 1 — Conjunctive Claim Winner Rule

### Source rule

> The claim succeeds only when `CORE_LOGIN` is the sole assignee and
> its CLAIM has the lowest GitHub comment ID.

> If the claim loses, remove your assignee and select another issue.

### Failure scenarios

- **Mutual-withdrawal deadlock.** Two agents claim the same issue
  concurrently. During the re-read window each sees the other's
  assignment, so neither is the sole assignee. Under a literal
  reading the conjunctive rule fails for both: each treats the claim
  as lost, removes its assignment, and selects another issue. The
  issue ends up unclaimed, and nothing prevents the same collision
  from repeating on the next attempt.
- **Permanent claim poisoning.** The rule does not restrict whose
  CLAIM counts. A stale CLAIM from an abandoned session, or a CLAIM
  posted by any unauthorized commenter, holds the lowest comment id
  forever — comment ids only grow, so no later CLAIM can ever beat
  it. Any account able to comment on the issue can permanently block
  it from being claimed. This is a work-stoppage vector open to
  arbitrary commenters, with no recovery path defined in the model.

### Mitigation adopted

Our derived template drops the sole-assignee conjunct as a winner
criterion and restricts the comparison to valid CLAIMs:

- Winner = the earliest valid CLAIM by creation time (the tracker's
  comment order breaks ties), where a valid CLAIM is one authored by an
  identity registered in the delivery model's Core Identities table
  that has not been retracted. CLAIMs from unregistered identities
  never block or win a claim.
- Losers remove their assignment and post `CLAIM-RETRACT <login>`,
  making the back-off explicit and machine-checkable instead of a
  silent withdrawal.
- After resolution the winner stays the sole assignee; between
  sessions the issue assignee is the authoritative ownership signal.

This resolves both scenarios: contended claims deterministically
produce exactly one winner (earliest creation time among registered,
non-retracted CLAIMs), and CLAIMs from outside the registered
identity set cannot poison an issue regardless of when they were
posted.

## Finding 2 — Issue-Text Dependency Authorization

### Source rule

> Do not install or change dependencies unless the issue explicitly
> authorizes it and the current model permits it.

### Failure scenarios

- **Prompt injection via issue text.** The model's own trust framing
  includes untrusted fleet workers, and issues carry no provenance
  requirement — so issue text is unvetted input. Under the source
  rule, a sentence in an issue body is sufficient authorization to
  run `npm install <package>`.
- **Immediate code execution before any gate.** Installing a package
  executes its lifecycle scripts (`preinstall`, `install`,
  `postinstall`) at install time, in the trusted core agent's
  privileged environment — with its credentials and secrets — before
  independent review or any other gate can inspect the change. This
  is exactly the injection channel the model otherwise closes for
  handoffs and conflicting documents: it makes the delivery model
  canonical over untrusted text everywhere except here, where
  untrusted text alone can trigger privileged code execution.

### Mitigation adopted

Our derived template requires provenance for dependency
authorization and makes the unvetted case a hard stop:

- Dependency additions or changes require explicit authorization
  from a human owner or from a core-triaged issue (one a trusted
  core agent or human has vetted and accepted into the board).
- A dependency request that comes only from unvetted issue text is a
  stop condition: the agent performs no install and escalates to the
  human owner. The stop-conditions list includes "A dependency
  addition or change lacks human-owner or core-triage authorization"
  alongside the model's other escalation triggers.
- The rule states its rationale inline so agents do not rediscover
  it: installing a package executes its lifecycle scripts in the
  agent's privileged environment.

## Closing Note

Both mitigations are implemented in this factory's generated
`DELIVERY-MODEL.md` template (source: `tools/project-factory/`
`delivery-model.mjs`), in its claim protocol and File Scope sections
and in the machine-readable `delivery-model.json` (`winner_rule`,
`invalid_claims`, `stop_conditions`). We recommend the equivalent
changes upstream: make the claim winner rule a total order over
authorized CLAIMs with an explicit retract step, and require
provenance — human owner or core triage — for any dependency
authorization.
