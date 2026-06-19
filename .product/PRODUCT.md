# Product Development Orchestrator

Date: 2026-06-19
Status: Discovery baseline

## Vision

Product Development Orchestrator is a project-creation system: a meta-product used to create new projects from raw ideas. It moves an idea from intake through research, PRD, backlog, implementation planning, AI-agent execution, verification, audit, and release readiness.

The current repository is a documentation-first multi-agent framework for Claude Code. This product layer reframes that framework from "coding cycle automation" into a broader project-creation operating system.

## What This Product Is

- A structured product workspace with durable project memory in `.product/`.
- A role-based agent operating model with durable instructions in `.agents/`.
- A project factory that can turn a short brief into a structured project package.
- An idea selector that can rank several candidate project ideas and choose one for a demo or next project package.
- A generator of project-ready artifacts: product definition, requirements, research notes, PRD, design spec, backlog, technical plan, verification gates, and release checklist.
- A local demo UI for ranking candidate ideas before generating project packages.
- A starter HTTP scaffold that proves generated projects can start as runnable software, while keeping implementation approval blocked.
- A phase loop for product work: discuss, research, plan, execute, verify, audit, and decide.
- A traceability system connecting requirements, phases, plans, tasks, verification, UAT, and release decisions.
- A governance layer for legal, privacy, AI-risk, security, and audit checkpoints.

## What This Product Is Not

- Not a legal opinion engine.
- Not an autonomous release authority.
- Not a live AI model yet; current scoring is deterministic and explainable.
- Not merely a tool for managing this repository.
- Not just a code generator; code generation is downstream of project definition and approval.
- Not a substitute for real legal, privacy, security, or AI-risk approval.
- Not a replacement for human product ownership, legal review, security review, or DPIA ownership.
- Not yet a production application. The generated scaffold is a runnable starter only.
- Not a market-validated product yet. Market statements must remain hypotheses until sourced.

## Target Users

- Product owners turning vague initiatives into execution-ready work.
- Founders and operators who need AI-assisted product planning with governance.
- Engineering leads coordinating AI agents across specs, plans, implementation, and reviews.
- Compliance/security stakeholders who need audit trails before release.
- Builders and agencies that repeatedly create new client or internal projects and need a repeatable project-creation workflow.

## Existing Repository Context

- Existing project type: documentation and agent-command framework.
- Existing agent system: `.claude/agents/` and `.claude/commands/`.
- Existing documentation: `README.md`, `CLAUDE.md`, `docs/integration/interface.md`, brand/design-system docs, and ADR template.
- Existing app implementation: not present in the scanned repository.
- Existing stack: no `package.json`, `pyproject.toml`, source directory, or test runner config found during discovery.

## Source Inspirations

- GSD Core: phase loop, planning artifacts, persistent project state, requirement traceability, verification gates, specialist agents.
- Superpowers: brainstorming before coding, approved plans, short tasks, TDD where practical, subagent-driven development, review before finishing.
- Local framework: Claude Code command/agent structure, ADR-first delivery, audit manifests, Trasti design-system rules.

References:
- https://docs.opengsd.net/core/concepts/workflow
- https://docs.opengsd.net/core/concepts/planning-artifacts
- https://docs.opengsd.net/core/concepts/agents
- https://raw.githubusercontent.com/obra/superpowers/main/README.md

## Product Principles

1. Documents and decisions precede implementation.
2. Every requirement has a stable `REQ-XXX` identifier.
3. Every phase maps to requirements and has a verification artifact.
4. Agents operate with least privilege.
5. Executors may modify code only from an approved plan.
6. Review, verification, security, and audit agents are read-only toward implementation code.
7. Legal, privacy, security, AI-risk, and release gates require human approval.
8. Assumptions are explicit and labeled `ASSUMPTION`.
9. Market, legal, and compliance claims require sources.
10. Release is blocked by unresolved critical security, privacy, legal, or AI-risk findings.
11. Each created project should leave behind a complete, portable project package: purpose, scope, requirements, decisions, backlog, plan, verification, and audit trail.

## Evolution Rules

- Update `.product/STATE.md` after meaningful work.
- Update `.product/AUDIT-LOG.md` when agents create, change, verify, or reject artifacts.
- Update `.product/DECISIONS.md` for scope, architecture, governance, and release decisions.
- Keep `.claude/` as the current Claude-specific implementation layer unless a later phase explicitly replaces it.
- Keep `.agents/` tool-agnostic enough for Codex, Claude Code, Cursor, and future orchestrators.
