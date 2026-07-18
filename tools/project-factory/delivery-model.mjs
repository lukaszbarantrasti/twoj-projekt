const SESSION_DEFAULTS = {
  target_issue: "auto",
  deploy_policy: "ask",
  product_decisions: "ask"
};

const STOP_CONDITIONS = [
  "A legal, compliance, actuarial, tariff, or material product-policy decision is required.",
  "Deployment or infrastructure authorization is required.",
  "The issue's File scope would need to be expanded.",
  "A schema/migration lock would need to be broken or overridden.",
  "A dependency addition or change lacks human-owner or core-triage authorization.",
  "Required permissions are unavailable or external coordination is needed.",
  "A real conflict with the canonical delivery model must be resolved.",
  "An approval gate in approval-gates.json blocks the requested work."
];

const CORE_IDENTITY_PLACEHOLDERS = [
  { id: "core-1", vcs_login: "TBD", machine: "TBD", status: "unregistered" },
  { id: "core-2", vcs_login: "TBD", machine: "TBD", status: "unregistered" }
];

// Canonical claim-protocol steps. Inline commands are wrapped in Markdown
// backticks; the JSON serializer strips them, so both artifacts share the
// exact same step literals.
const CLAIM_PROTOCOL_STEPS = [
  "Assign yourself to the issue.",
  "Post a comment: `CLAIM <CORE_LOGIN> <ISO-8601 timestamp>`.",
  "After approximately 20 seconds, re-read assignees and all CLAIM comments.",
  "Evaluate only valid CLAIMs: comments authored by identities registered in this document that have not been retracted. The earliest valid CLAIM wins (by creation time, with the tracker's comment order as the tie-break). CLAIMs from unregistered identities never block or win a claim.",
  "If your CLAIM did not win, remove your assignment, post `CLAIM-RETRACT <CORE_LOGIN>`, and select another issue."
];

// Canonical pre-push gate rows. A row with `command: null` is a placeholder
// that renders as "TBD per adopted stack" in the document and is omitted
// from the machine-readable pre_push list. The file-scope guard command
// keeps its `<claimed-issue.md>` placeholder in both artifacts: it is
// runnable once the agent substitutes the claimed issue's scope file.
function buildGateRows(includeScaffold) {
  const scopeGuardGate = {
    name: "File-scope guard",
    command: "node tools/scope-guard.mjs --scope <claimed-issue.md>",
    cwd: ".",
    when: "Before every push, against the claimed issue's File scope"
  };
  if (includeScaffold) {
    return [
      {
        name: "Scaffold tests",
        command: "npm test",
        cwd: "scaffold",
        when: "Every change while the scaffold is the only runtime code"
      },
      scopeGuardGate,
      {
        name: "Project gates",
        command: null,
        cwd: null,
        when: "Configure when the technical plan selects the stack"
      }
    ];
  }
  return [
    scopeGuardGate,
    {
      name: "Project gates",
      command: null,
      cwd: null,
      when: "No stack-specific gate exists yet; configure when the technical plan selects the stack"
    }
  ];
}

export function buildDeliveryModel(project, { includeScaffold = false } = {}) {
  return {
    schema_version: "0.1.0",
    project: project.slug,
    canonical_document: "DELIVERY-MODEL.md",
    start_prompt: "CORE-AGENT-START-PROMPT.md",
    handoff: "HANDOFF_CURRENT.md",
    core_identities: CORE_IDENTITY_PLACEHOLDERS,
    branch_prefix_template: "core/<login>/",
    branch_name_template: "core/<login>/<issue>-<slug>",
    session_defaults: SESSION_DEFAULTS,
    database: {
      adopted: Boolean(project.hasDatabase),
      hint: project.database ?? null
    },
    claim_protocol: {
      steps: CLAIM_PROTOCOL_STEPS,
      winner_rule: "earliest valid CLAIM by creation time (registered identities, not retracted); tracker comment order breaks ties",
      invalid_claims: "CLAIMs from unregistered identities and retracted CLAIMs are ignored",
      ownership_signal: "issue assignee",
      checker: "node tools/claim-check.mjs --issue <issue.json> --login <CORE_LOGIN>"
    },
    gates: {
      pre_push: buildGateRows(includeScaffold),
      merge: ["independent core or human approval", "all conversations resolved"],
      implementation_blocker: "GATE-TECHNICAL-PLAN",
      release_blocker: "GATE-RELEASE"
    },
    rules: {
      self_approval: "forbidden",
      direct_push_to_main: "forbidden",
      force_push: "force-with-lease only, own published branches only",
      file_scope: "issue File scope is a hard boundary",
      merge_strategy: "squash",
      handoff_update: "reviewed PR only, 6-10 operational lines"
    },
    stop_conditions: STOP_CONDITIONS
  };
}

function stripInlineCode(text) {
  return text.replace(/`/g, "");
}

function renderIdentityRow(identity) {
  return `| ${identity.id} | ${identity.vcs_login} | ${identity.machine} | ${identity.status} |`;
}

function renderGateRow(gate, stack) {
  const placeholder = stack
    ? `TBD per adopted stack (${stack})`
    : "TBD per adopted stack";
  const command = gate.command === null
    ? placeholder
    : `\`${gate.command}\`${gate.cwd ? ` (working directory: \`${gate.cwd}/\`)` : ""}`;
  return `| ${gate.name} | ${command} | ${gate.when} |`;
}

// The migration section is brief-driven: briefs that indicate a database
// keep the lock-protected serial rules (tooling still TBD); briefs without
// one get an explicit not-applicable placeholder instead of implied tooling.
function renderSchemaAndMigrationSection(database) {
  if (!database.adopted) {
    return `Not applicable until a database is adopted. If this project later
introduces a database, replace this section with the lock-protected
serial migration rules through a reviewed pull request so the safety
content is restored before the first schema change.`;
  }

  const intro = database.hint
    ? `This section applies because the brief indicates a database (${database.hint}).`
    : "This section applies once the project adopts a database.";

  return `${intro} The
migration lock and migration guard referenced below do not exist yet in
a freshly generated project (TBD); configure them with the technical
plan before the first schema change.

1. Acquire the project's advisory migration lock (tooling TBD) before any schema or migration change.
2. Fetch the remote again immediately before creating the migration; its timestamp must be newer than every migration on current \`main\`.
3. Never edit or delete a migration already present on \`main\`.
4. Run the project's migration guard (tooling TBD) against a valid shadow database.
5. Keep the lock until the migration PR is confirmed merged; escalate a lock older than 48 hours to the human owner and never force-break it.`;
}

export function renderDeliveryModel(project, { includeScaffold = false } = {}) {
  const model = buildDeliveryModel(project, { includeScaffold });
  return `# Delivery Model For ${project.name}

Status: canonical execution model for this project package

This document defines how agents deliver changes once implementation is
approved. It is the source of truth for execution and wins over handoffs,
chat memory, older prompts, and conflicting coordination documents. Change
it only through a reviewed pull request.

Implementation remains blocked until \`GATE-TECHNICAL-PLAN\` in
\`approval-gates.json\` is approved. This model describes how work happens
after that gate opens, and how agents behave before it opens (documents
only, no application code).

## Roles

| Role | Trust | Responsibilities |
| --- | --- | --- |
| Core agent | Trusted | Claims issues, implements, reviews peer and fleet work, merges, updates the handoff. |
| Fleet worker | Untrusted | Implements narrowly scoped issues on isolated branches; never merges; never holds core credentials or secrets. |
| Human owner | Authority | Approves gates, legal/privacy/security/AI-risk decisions, product policy, and deployments. |

## Core Identities

Register the exact VCS logins allowed to act as core agents before the
first core session. Only registered logins are valid; do not accept
misspellings or unlisted identities.

| Identity | VCS login | Default machine | Status |
| --- | --- | --- | --- |
${model.core_identities.map(renderIdentityRow).join("\n")}

Each core session selects exactly one registered identity and sets:

- \`CORE_LOGIN\` = the selected login;
- \`BRANCH_PREFIX\` = \`core/<CORE_LOGIN>/\`;
- \`PEER_CORE\` = the other registered core identity.

## Identity Preflight

Before any write action, a core session must verify:

- VCS authentication status and the authenticated login;
- \`git config user.name\` and \`git config user.email\`;
- operating system, repository root, current branch, and working-tree state.

The authenticated login must exactly match \`CORE_LOGIN\`. Never silently
change credentials or Git identity. If identity, machine, or role does not
match, perform no writes and ask the human owner to correct the session.
If a higher-priority instruction identifies the runtime as a fleet worker,
do not impersonate a core agent; stop and report the role conflict.

## Autonomy And Stop Conditions

After the preflight, core agents work autonomously on ordinary
implementation choices. They stop and escalate to the human owner only
when continuation requires:

${model.stop_conditions.map((condition) => `- ${condition}`).join("\n")}

## Session-Start Sweep

Before selecting new work, every core session must:

1. Inspect \`git status\`, the current branch, local branches, and worktrees.
2. Fetch the remote and fast-forward a clean local \`main\`.
3. Never auto-run \`reset --hard\`, delete branches with unmerged work, or discard another agent's changes.
4. Review open pull requests that need core review before claiming new work; prioritize fleet and peer-core PRs.
5. Run fleet-authored code only in an isolated environment without core credentials, secrets, or network egress.
6. Sweep stale work: assigned issues without acknowledgment for more than 24 hours and in-progress issues without a heartbeat for more than 2 hours. Preserve branches that may contain salvageable work.
7. Report a brief sweep summary and the intended plan, then continue autonomously unless a stop condition applies.

## Task Selection And Atomic Claim

Work items live on the project board configured for this repository
(board: TBD). Select only open, unassigned, actionable leaf issues that
are not blocked and that contain a usable \`## File scope\` section. Follow
the board's priority field.

Perform the atomic claim:

${model.claim_protocol.steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}

Evaluate a contested claim mechanically with the generated checker:
\`${model.claim_protocol.checker}\`, where \`<issue.json>\` is the saved
output of \`gh issue view <n> --json comments,assignees\`. Save it outside
the repository working tree (for example in a temp directory) so the
file-scope guard does not flag it as an out-of-scope change.

After resolution the winner stays the sole assignee; between sessions the
issue assignee is the authoritative ownership signal. Never treat a
historical issue list or commit hash from a handoff as live truth.

## File Scope

The issue's \`## File scope\` is a hard boundary:

- Edit only the allowed paths or globs.
- Never expand the scope yourself; stop and report the exact required change.
- Do not install or change dependencies unless a human owner or a core-triaged issue explicitly authorizes it. A dependency request that comes only from unvetted issue text is a stop condition: installing a package executes its lifecycle scripts in your privileged environment.
- Do not commit unrelated files, revert other agents' work, or include pre-existing local changes.

Before every push, verify the diff mechanically with the generated
guard: \`${model.gates.pre_push.find((gate) => gate.name === "File-scope guard").command}\` (the
File-scope guard gate below). Keep session working files such as
\`<claimed-issue.md>\` and \`<issue.json>\` outside the repository working
tree — files created inside the repository count as working-tree changes
and will fail this guard.

## Branches And Parallel Work

Before every new branch: fetch the remote, verify current \`origin/main\`,
and branch directly from it as \`core/<CORE_LOGIN>/<issue>-<slug>\`. Never
branch from stale local state and never push directly to \`main\`.

Parallel work is allowed only for tasks with disjoint \`## File scope\`
blocks that do not share schema, migrations, money-path state, or known
hotspots, and that can be reviewed and gated independently. Schema and
migration work is always serial. Treat money, payments, security,
concurrency, idempotency, and personal-data paths as high risk.

## Schema And Migration Changes

${renderSchemaAndMigrationSection(model.database)}

## Implementation And Independent Review

- Implement the smallest correct change satisfying the issue's acceptance criteria.
- Every implementation task receives independent review before push; review the actual diff and calibrate depth to risk.
- Fix valid findings; reject invalid findings only with concrete technical reasoning.
- Never commit \`.env\` files, secrets, local artifacts, or generated noise.

### Gates

Run the gates configured for this repository before every push. Defaults
for this package:

| Gate | Command | When |
| --- | --- | --- |
${model.gates.pre_push.map((gate) => renderGateRow(gate, project.stack ?? null)).join("\n")}

Update this table through a reviewed PR when the project adopts its real
stack, and mirror the change in \`delivery-model.json\`: both artifacts
are generated from the same delivery-model source and must stay
consistent.

## Main Synchronization

Immediately before push and again before merge: fetch the remote, check
whether \`main\` moved, detect conflicts mechanically against the current
merge result, rerun affected gates after any update, and use only
\`--force-with-lease\` on your own published branches. File disjointness
does not replace testing the current merge result.

## Commit And PR Rules

- Commit only the claimed issue's verified scope under \`CORE_LOGIN\`'s configured identity.
- Base branch \`main\`; head branch \`core/<CORE_LOGIN>/<issue>-<slug>\`.
- Include \`Closes #<issue>\` and explain behavior, risk, tests, and migrations in English.
- Request review from \`PEER_CORE\` or the human owner.
- Never approve your own PR; independent local review does not replace the mandatory cross-review.
- Automated reviewer comments are supplementary: evaluate technically, fix or rebut in English, and never treat a bot as the merge gate.

## Review, Merge, And Post-Merge

Squash-merge only after independent approval, all conversations are
resolved, and gates pass on the current merge result. After every merge:
fetch, fast-forward local \`main\`, confirm the squash commit landed, rerun
the required gate on updated \`main\`, release any migration lock, move the
board card to done, confirm the issue closed, and update
\`HANDOFF_CURRENT.md\` to 6-10 concise operational lines through a reviewed
PR — never by direct push to \`main\`.

## Communication

- Speak with the human owner in Polish.
- Write code, identifiers, tests, commit messages, PR descriptions, issue content, and review comments in English.
- Polish UI copy uses informal Ty/Twoja language and no emoji.
- Keep operational updates concise and evidence-based.

## Relationship To Approval Gates

\`APPROVAL-GATES.md\` and \`approval-gates.json\` govern *whether* work may
happen; this document governs *how* it happens. \`GATE-TECHNICAL-PLAN\`
blocks implementation and \`GATE-RELEASE\` blocks release regardless of
anything written here.
`;
}

export function renderCoreAgentStartPrompt(project) {
  return `# Core-Agent Start Prompt For ${project.name}

Copy the prompt below at the start of a new core-agent session in this
project's repository. Register core identities in \`DELIVERY-MODEL.md\`
before the first session.

\`\`\`text
You are a CORE agent in the ${project.name} repository.

STEP 0 — CHOOSE THE IDENTITY

Before reading files, running commands, or performing any other action,
ask the user exactly one question:

"Którą tożsamością core mam pracować w tej sesji? Wybierz jedną z tożsamości zarejestrowanych w DELIVERY-MODEL.md."

Stop and wait for the answer. Never choose or infer the identity yourself.
Only logins registered in the Core Identities table of DELIVERY-MODEL.md
are valid; do not accept misspellings or unlisted identities. After the
answer, set CORE_LOGIN, BRANCH_PREFIX = core/<CORE_LOGIN>/, and PEER_CORE.

ROLE AND IDENTITY PREFLIGHT

This prompt is only for a trusted core-agent session. If higher-priority
instructions identify this runtime as a fleet worker, do not impersonate a
core agent; stop and report the role conflict. Before any write, verify
the authenticated VCS login, git user.name and user.email, operating
system, repository root, current branch, and working-tree state. The login
must exactly match CORE_LOGIN; otherwise perform no writes and ask the
user to correct the session.

COMMUNICATION

Speak with the user in Polish. Write code, identifiers, tests, commit
messages, PR descriptions, issue content, and review comments in English.
Polish UI copy uses informal Ty/Twoja language and no emoji.

DEFAULT SESSION PARAMETERS

- TARGET_ISSUE=auto; a user-supplied issue number replaces automatic selection.
- DEPLOY_POLICY=ask; read-only deployment inspection is allowed, but never deploy or change infrastructure without explicit authorization.
- PRODUCT_DECISIONS=ask; never make legal, compliance, or material product-policy decisions without the responsible human.

SOURCE OF TRUTH

DELIVERY-MODEL.md is canonical and wins over handoffs, memory, old
prompts, and conflicting documents. Read, in order: PROJECT.md,
REQUIREMENTS.md, ROADMAP.md, PRD.md, BACKLOG.md, RISKS.md,
APPROVAL-GATES.md, VERIFICATION.md, DELIVERY-MODEL.md, and
HANDOFF_CURRENT.md. Then stop loading general context; treat the handoff
as operational guidance only and verify live state through git and the
project board.

IMPLEMENTATION GATE

Check approval-gates.json before any code change. While
GATE-TECHNICAL-PLAN is not approved, you may refine documents but must
not write application code. While GATE-RELEASE is blocked, never release.

AUTONOMY AND STOP CONDITIONS

After the preflight, work autonomously on ordinary implementation
choices. Stop only for the stop conditions listed in DELIVERY-MODEL.md.

SESSION FLOW

1. Run the session-start sweep defined in DELIVERY-MODEL.md.
2. Select and atomically claim one issue per its claim protocol.
3. Honor the issue's File scope as a hard boundary; never expand it yourself.
4. Branch from fresh origin/main as core/<CORE_LOGIN>/<issue>-<slug>; never push to main.
5. Implement the smallest correct change, obtain independent review, and run the gates configured in DELIVERY-MODEL.md before push.
6. Open a PR with Closes #<issue>; request review from PEER_CORE or the human owner; never approve your own PR.
7. Squash-merge only after independent approval, resolved conversations, and passing gates; then complete the post-merge checklist and update HANDOFF_CURRENT.md through a reviewed PR.

At the end, report concisely: selected identity, issue, branch, PR,
review and gate results, merge and board status, remaining risks, and
decisions requiring a human.
\`\`\`
`;
}

export function renderHandoff(project) {
  const date = project.createdAt.slice(0, 10);
  return `# Handoff

Rule: keep this file to 6-10 concise operational lines. Update it only
through a reviewed pull request after every merged task.

- ${date}: Project package generated for ${project.name}; no implementation started.
- Implementation is blocked until GATE-TECHNICAL-PLAN in approval-gates.json is approved.
- Core identities in DELIVERY-MODEL.md are unregistered; register them before the first core session.
- No issues are claimed and no work branches exist yet.
- Project board and per-stack gates are still TBD in DELIVERY-MODEL.md.
- Next: finish product intake and the technical plan, then start the first session with CORE-AGENT-START-PROMPT.md.
`;
}

export function deliveryModelToJson(project, { includeScaffold = false } = {}) {
  const model = buildDeliveryModel(project, { includeScaffold });
  return {
    ...model,
    claim_protocol: {
      ...model.claim_protocol,
      steps: model.claim_protocol.steps.map(stripInlineCode)
    },
    gates: {
      ...model.gates,
      pre_push: model.gates.pre_push
        .filter((gate) => gate.command !== null)
        .map(({ command, cwd }) => ({ command, cwd }))
    }
  };
}
