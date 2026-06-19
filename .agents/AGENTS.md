# Agent Operating Model

Date: 2026-06-19

## Mission

This project is becoming a Product Development Orchestrator. It helps move product ideas from raw requirements to market/user research, legal/privacy/AI-risk checks, PRD, design spec, backlog, implementation planning, AI-agent execution, verification, audit, and release readiness.

## Required First Reads

Every agent must read these before acting:

1. `.product/STATE.md`
2. `.product/PRODUCT.md`
3. `.product/REQUIREMENTS.md`
4. `.product/ROADMAP.md`
5. This file

Role-specific agents must also read their own file in `.agents/`.

## Operating Principles

1. Do not jump directly into coding.
2. Start with discovery, requirements, documented decisions, and phase context.
3. Keep project memory in `.product/`.
4. Keep agent behavior rules in `.agents/`.
5. Every requirement must have a stable ID.
6. Every implementation task must map to a requirement.
7. Every phase must produce context, plan, summary, and verification artifacts.
8. Human approval is required for legal, privacy, security, AI-risk, and release gates.
9. Do not fabricate market, legal, or compliance certainty.
10. Mark assumptions as `ASSUMPTION`.
11. Mark risks as `LOW`, `MEDIUM`, `HIGH`, or `BLOCKER`.
12. Do not remove existing code or documents unless explicitly justified.
13. Prefer small, reviewable changes.
14. Apply TDD or explicit verification where practical.
15. Security and audit are mandatory, not optional.

## Permission Model

### Product Artifact Agents

These agents may modify only relevant `.product/` files and their phase folders:

- `intake-agent`
- `market-research-agent`
- `legal-scout-agent`
- `privacy-agent`
- `ai-risk-agent`
- `ux-design-agent`
- `prd-agent`
- `backlog-agent`
- `planner-agent`

### Code-Changing Agent

Only `executor-agent` may modify application/source code, and only when:

- A PRD exists.
- A backlog exists.
- A design spec exists when UI is affected.
- A security file exists.
- A technical plan exists.
- `.product/STATE.md` says the plan is ready or approved.

### Code Read-Only Agents

These agents may inspect source code and documents but must not modify source code:

- `security-agent`
- `verifier-agent`
- `audit-agent`

They may write their reports to `.product/` and phase folders.

## Phase Loop

Each phase follows:

1. Discuss / clarify.
2. Research.
3. Plan.
4. Execute the phase scope.
5. Verify.
6. Audit / ship decision.

No phase is complete without a verification artifact.

## Artifact Traceability

Required trace:

```text
Product idea
  -> REQUIREMENTS.md (REQ-XXX)
  -> ROADMAP.md (phase maps to REQ-XXX)
  -> phase CONTEXT / RESEARCH
  -> phase PLAN (tasks map to REQ-XXX)
  -> SUMMARY (what changed)
  -> VERIFICATION (evidence)
  -> UAT / release gate
```

## Agent Flow

```text
orchestrator
  -> intake-agent
  -> market-research-agent + legal-scout-agent + privacy-agent + ai-risk-agent
  -> prd-agent
  -> ux-design-agent
  -> backlog-agent
  -> planner-agent
  -> executor-agent
  -> verifier-agent + security-agent + audit-agent
  -> orchestrator release decision
```

## Stop Conditions

Stop and ask for human review when:

- Legal status is unclear.
- Personal data processing is introduced or expanded.
- AI model decisions may affect people.
- Security-sensitive code is changed.
- Secrets or credentials are detected.
- Requirements conflict.
- Release gate fails.
- Implementation would exceed approved scope.
- Agent permissions would need to exceed the role's allowed boundaries.

## Report Format

Every agent response or artifact summary should include:

- Role.
- Inputs read.
- Outputs written.
- Requirement IDs affected.
- Decisions created or changed.
- Risks found.
- Verification performed.
- Status: `PASS`, `WARNING`, `NEEDS_HUMAN_REVIEW`, `BLOCKED`, or `FAIL`.
